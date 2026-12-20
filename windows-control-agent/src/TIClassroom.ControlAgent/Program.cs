using System.Drawing;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Windows.Forms;

namespace TIClassroom.ControlAgent;

internal static class Program
{
    private static readonly Regex ExtensionIdPattern = new("^[a-p]{32}$", RegexOptions.Compiled | RegexOptions.CultureInvariant);

    [STAThread]
    private static void Main(string[] args)
    {
        try
        {
            string configDirectory = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "TIClassroomControl");
            string idFile = Path.Combine(configDirectory, "extension-id.txt");
            string expectedId = File.Exists(idFile) ? File.ReadAllText(idFile).Trim() : string.Empty;
            bool validParentWindowArg = args.Length == 1
                || (args.Length == 2 && Regex.IsMatch(args[1], @"^(--parent-window=)?\d+$", RegexOptions.CultureInvariant));
            if (!ExtensionIdPattern.IsMatch(expectedId) || !validParentWindowArg
                || !string.Equals(args[0], $"chrome-extension://{expectedId}/", StringComparison.Ordinal))
            {
                Console.Error.WriteLine("Native host rejeitado: origem Chrome ou ID de extensão não corresponde à instalação local.");
                return;
            }

            ApplicationConfiguration.Initialize();
            Application.Run(new AgentApplicationContext());
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine($"Falha fatal no agente: {ex.GetType().Name}: {ex.Message}");
        }
    }
}

internal sealed class AgentApplicationContext : ApplicationContext
{
    private const int MaxFrameBytes = 16 *  1024;
    private const int MaxEventsPerSecond = 120;
    private static readonly Regex SessionPattern = new("^[A-Za-z0-9_-]{8,128}$", RegexOptions.Compiled | RegexOptions.CultureInvariant);
    private static readonly Regex RequestPattern = new("^[A-Za-z0-9_-]{1,64}$", RegexOptions.Compiled | RegexOptions.CultureInvariant);
    private readonly Stream _input = Console.OpenStandardInput();
    private readonly Stream _output = Console.OpenStandardOutput();
    private readonly object _writeLock = new();
    private readonly Control _dispatcher = new();
    private readonly NotifyIcon _tray;
    private readonly ToolStripMenuItem _stateItem;
    private readonly System.Windows.Forms.Timer _leaseTimer;
    private readonly Queue<DateTime> _eventTimes = new();
    private readonly HashSet<ushort> _heldKeys = new();
    private readonly HashSet<string> _heldButtons = new(StringComparer.Ordinal);
    private bool _connected = true;
    private bool _disposed;
    private string? _sessionId;
    private DateTimeOffset _leaseDeadline;
    private string _teacherName = string.Empty;

    internal AgentApplicationContext()
    {
        _ = _dispatcher.Handle;
        var menu = new ContextMenuStrip();
        _stateItem = new ToolStripMenuItem("Controle remoto: inativo") { Enabled = false };
        var revokeItem = new ToolStripMenuItem("Revogar controle agora", null, (_, _) => Revoke("student_revoked", notifyNative: true));
        var exitItem = new ToolStripMenuItem("Encerrar agente", null, (_, _) => ExitAgent());
        menu.Items.Add(_stateItem);
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add(revokeItem);
        menu.Items.Add(exitItem);
        _tray = new NotifyIcon
        {
            Icon = SystemIcons.Application,
            Text = "TI Classroom — controle inativo",
            ContextMenuStrip = menu,
            Visible = true
        };
        _tray.DoubleClick += (_, _) => _tray.ShowBalloonTip(1500, "TI Classroom", StatusText(), ToolTipIcon.Info);
        _leaseTimer = new System.Windows.Forms.Timer { Interval = 500 };
        _leaseTimer.Tick += (_, _) =>
        {
            if (_sessionId is not null && DateTimeOffset.UtcNow >= _leaseDeadline)
                Revoke("lease_expired", notifyNative: true);
        };
        _leaseTimer.Start();
        _ = Task.Run(ReadLoopAsync);
    }

    private async Task ReadLoopAsync()
    {
        try
        {
            while (_connected)
            {
                byte[]? frame = await ReadFrameAsync(_input, MaxFrameBytes).ConfigureAwait(false);
                if (frame is null) break;
                using JsonDocument document = JsonDocument.Parse(frame, new JsonDocumentOptions { MaxDepth = 8, CommentHandling = JsonCommentHandling.Disallow, AllowTrailingCommas = false });
                JsonElement root = document.RootElement;
                await OnUiAsync(() => HandleRequest(root)).ConfigureAwait(false);
            }
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine($"Native host encerrou leitura: {ex.GetType().Name}: {ex.Message}");
        }
        finally
        {
            _connected = false;
            try
            {
                await OnUiAsync(() =>
                {
                    Revoke("native_disconnect", notifyNative: false);
                    ExitThread();
                }).ConfigureAwait(false);
            }
            catch { /* aplicação já encerrada */ }
        }
    }

    private void HandleRequest(JsonElement root)
    {
        if (!root.ValueKind.Equals(JsonValueKind.Object) || !root.TryGetProperty("type", out JsonElement typeElement) || typeElement.ValueKind != JsonValueKind.String)
        {
            Console.Error.WriteLine("Mensagem Native Messaging inválida: objeto/type obrigatório.");
            return;
        }

        string type = typeElement.GetString()!;
        try
        {
            switch (type)
            {
                case "STATUS":
                    if (!HasExactProperties(root, "type")) throw new FormatException("Schema STATUS inválido.");
                    WriteStatus();
                    break;
                case "REQUEST_CONTROL":
                    HandleControlRequest(root);
                    break;
                case "INPUT":
                    HandleInput(root);
                    break;
                case "REVOKE":
                    HandleRevoke(root);
                    break;
                default:
                    throw new FormatException("Tipo não aceito.");
            }
        }
        catch (Exception ex) when (ex is FormatException or InvalidOperationException or KeyNotFoundException or OverflowException)
        {
            Console.Error.WriteLine($"Mensagem Native Messaging recusada ({type}): {ex.Message}");
        }
    }

    private void HandleControlRequest(JsonElement root)
    {
        if (!HasExactProperties(root, "type", "requestId", "sessionId", "teacherName", "leaseSeconds")) throw new FormatException("Schema REQUEST_CONTROL inválido.");
        string requestId = GetString(root, "requestId", 1, 64);
        string sessionId = GetSessionId(root, "sessionId");
        string teacherName = GetString(root, "teacherName", 1, 80);
        int leaseSeconds = GetInt(root, "leaseSeconds");
        if (!RequestPattern.IsMatch(requestId)) throw new FormatException("requestId inválido.");
        if (teacherName.Trim().Length == 0 || leaseSeconds is < 15 or > 300) throw new FormatException("Nome ou duração fora dos limites.");

        bool granted = false;
        long? leaseEndsAt = null;
        string safeTeacherName = new(teacherName.Where(c => !char.IsControl(c)).Take(80).ToArray());
        if (_sessionId is null && safeTeacherName.Trim().Length > 0)
        {
            DialogResult answer = MessageBox.Show(
                $"O professor “{safeTeacherName}” solicita controle remoto do mouse e teclado por até {leaseSeconds} segundos.\n\n" +
                "Confira se você reconhece o professor. O nome é informado pelo aplicativo e não é uma identidade criptográfica.\n\n" +
                "Permitir controle?",
                "TI Classroom — aprovação local necessária",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Warning,
                MessageBoxDefaultButton.Button2,
                MessageBoxOptions.DefaultDesktopOnly);
            if (answer == DialogResult.Yes)
            {
                _sessionId = sessionId;
                _teacherName = safeTeacherName;
                _leaseDeadline = DateTimeOffset.UtcNow.AddSeconds(leaseSeconds);
                _eventTimes.Clear();
                granted = true;
                leaseEndsAt = _leaseDeadline.ToUnixTimeMilliseconds();
                UpdateTray();
                _tray.ShowBalloonTip(2500, "TI Classroom — controle ativo", $"Controle ativo para {safeTeacherName}. Use o menu do ícone para revogar.", ToolTipIcon.Warning);
            }
        }
        var response = new Dictionary<string, object?>
        {
            ["type"] = "CONTROL_RESULT",
            ["requestId"] = requestId,
            ["granted"] = granted,
            ["sessionId"] = sessionId
        };
        if (leaseEndsAt.HasValue) response["leaseEndsAt"] = leaseEndsAt.Value;
        WriteMessage(response);
    }

    private void HandleInput(JsonElement root)
    {
        if (!HasExactProperties(root, "type", "sessionId", "event")) throw new FormatException("Schema INPUT inválido.");
        string sessionId = GetSessionId(root, "sessionId");
        if (!root.TryGetProperty("event", out JsonElement ev) || ev.ValueKind != JsonValueKind.Object || !ev.TryGetProperty("type", out JsonElement eventType) || eventType.ValueKind != JsonValueKind.String)
            throw new FormatException("Evento ausente.");
        if (_sessionId is null || !string.Equals(sessionId, _sessionId, StringComparison.Ordinal) || DateTimeOffset.UtcNow >= _leaseDeadline)
        {
            if (_sessionId is not null && DateTimeOffset.UtcNow >= _leaseDeadline) Revoke("lease_expired", notifyNative: true);
            return;
        }
        switch (eventType.GetString())
        {
            case "mouse_move":
                if (!HasExactProperties(ev, "type", "x", "y")) throw new FormatException("Schema mouse_move inválido.");
                double x = GetFiniteDouble(ev, "x");
                double y = GetFiniteDouble(ev, "y");
                if (x is < 0 or > 1 || y is < 0 or > 1) throw new FormatException("Coordenadas fora de 0..1.");
                if (!TakeRateToken()) return;
                SendMouseMove(x, y);
                break;
            case "mouse_button":
                if (!HasExactProperties(ev, "type", "button", "down")) throw new FormatException("Schema mouse_button inválido.");
                string button = GetString(ev, "button", 1, 10);
                bool buttonDown = GetBoolean(ev, "down");
                if (button is not ("left" or "right" or "middle")) throw new FormatException("Botão não permitido.");
                if (buttonDown && !_heldButtons.Contains(button) && !TakeRateToken()) return;
                if (buttonDown ? _heldButtons.Add(button) : _heldButtons.Remove(button)) SendMouseButton(button, buttonDown);
                break;
            case "wheel":
                if (!HasExactProperties(ev, "type", "delta")) throw new FormatException("Schema wheel inválido.");
                int delta = GetInt(ev, "delta");
                if (delta is 0 or < -1200 or > 1200) throw new FormatException("Wheel fora dos limites.");
                if (!TakeRateToken()) return;
                SendWheel(delta);
                break;
            case "key":
                if (!HasExactProperties(ev, "type", "code", "down")) throw new FormatException("Schema key inválido.");
                string code = GetString(ev, "code", 1, 24);
                bool keyDown = GetBoolean(ev, "down");
                if (!TryMapKey(code, out ushort vk)) throw new FormatException("Código de tecla não permitido.");
                bool ctrlHeld = _heldKeys.Contains(0xA2) || _heldKeys.Contains(0xA3);
                bool altHeld = _heldKeys.Contains(0xA4) || _heldKeys.Contains(0xA5);
                bool willHoldCtrl = ctrlHeld || (keyDown && (code is "ControlLeft" or "ControlRight"));
                bool willHoldAlt = altHeld || (keyDown && (code is "AltLeft" or "AltRight"));
                bool willHoldDelete = _heldKeys.Contains(0x2E) || (keyDown && code == "Delete");
                bool controlAltDelete = keyDown && willHoldCtrl && willHoldAlt && willHoldDelete;
                if (controlAltDelete) throw new FormatException("Ctrl+Alt+Delete é bloqueado.");
                if (keyDown && !_heldKeys.Contains(vk) && !TakeRateToken()) return;
                if (keyDown ? _heldKeys.Add(vk) : _heldKeys.Remove(vk)) SendKey(vk, keyDown);
                break;
            default:
                throw new FormatException("Tipo de evento não permitido.");
        }
    }

    private void HandleRevoke(JsonElement root)
    {
        if (!HasExactProperties(root, "type", "sessionId", "reason")) throw new FormatException("Schema REVOKE inválido.");
        string sessionId = GetSessionId(root, "sessionId");
        string reason = GetString(root, "reason", 1, 80);
        if (_sessionId is not null && string.Equals(sessionId, _sessionId, StringComparison.Ordinal))
            Revoke(reason, notifyNative: true);
    }

    private void Revoke(string reason, bool notifyNative)
    {
        string? oldSession = _sessionId;
        if (oldSession is null) return;
        ReleaseAllInputs();
        _sessionId = null;
        _teacherName = string.Empty;
        _eventTimes.Clear();
        UpdateTray();
        if (notifyNative && _connected)
            WriteMessage(new { type = "CONTROL_REVOKED", sessionId = oldSession, reason = SafeReason(reason) });
    }

    private void ExitAgent()
    {
        Revoke("agent_exit", notifyNative: true);
        _connected = false;
        ExitThread();
    }

    private void WriteStatus()
    {
        bool active = _sessionId is not null && DateTimeOffset.UtcNow < _leaseDeadline;
        if (!active && _sessionId is not null) Revoke("lease_expired", notifyNative: true);
        if (active) WriteMessage(new { type = "STATUS", available = true, active = true, sessionId = _sessionId });
        else WriteMessage(new { type = "STATUS", available = true, active = false });
    }

    private bool TakeRateToken()
    {
        DateTime now = DateTime.UtcNow;
        while (_eventTimes.Count > 0 && now - _eventTimes.Peek() >= TimeSpan.FromSeconds(1)) _eventTimes.Dequeue();
        if (_eventTimes.Count >= MaxEventsPerSecond) return false;
        _eventTimes.Enqueue(now);
        return true;
    }

    private void UpdateTray()
    {
        bool active = _sessionId is not null;
        string text = active ? $"Controle ativo — {_teacherName}" : "TI Classroom — controle inativo";
        _stateItem.Text = active ? "Controle remoto: ATIVO" : "Controle remoto: inativo";
        _tray.Text = text.Length <= 63 ? text : text[..63];
    }

    private string StatusText() => _sessionId is null ? "Controle remoto inativo." : $"Controle ativo para {_teacherName}. Escolha ‘Revogar controle agora’ no menu do ícone para parar imediatamente.";

    private static string SafeReason(string value)
    {
        string safe = new(value.Where(c => !char.IsControl(c)).Take(80).ToArray());
        return safe.Length == 0 ? "revoked" : safe;
    }

    private void ReleaseAllInputs()
    {
        foreach (ushort vk in _heldKeys.ToArray()) SendKey(vk, down: false);
        foreach (string button in _heldButtons.ToArray()) SendMouseButton(button, down: false);
        _heldKeys.Clear();
        _heldButtons.Clear();
    }

    private static void SendMouseMove(double x, double y)
    {
        int width = Math.Max(1, NativeMethods.GetSystemMetrics(NativeMethods.SM_CXSCREEN));
        int height = Math.Max(1, NativeMethods.GetSystemMetrics(NativeMethods.SM_CYSCREEN));
        int absoluteX = (int)Math.Round(x * 65535.0, MidpointRounding.AwayFromZero);
        int absoluteY = (int)Math.Round(y * 65535.0, MidpointRounding.AwayFromZero);
        var input = NativeMethods.Input.Mouse(absoluteX, absoluteY, 0, NativeMethods.MOUSEEVENTF_MOVE | NativeMethods.MOUSEEVENTF_ABSOLUTE);
        if (NativeMethods.SendInput(1, new[] { input }, System.Runtime.InteropServices.Marshal.SizeOf<NativeMethods.INPUT>()) != 1)
            Console.Error.WriteLine($"SendInput mouse move falhou no monitor primário {width}x{height}.");
    }

    private static void SendMouseButton(string button, bool down)
    {
        uint flag = button switch
        {
            "left" => down ? NativeMethods.MOUSEEVENTF_LEFTDOWN : NativeMethods.MOUSEEVENTF_LEFTUP,
            "right" => down ? NativeMethods.MOUSEEVENTF_RIGHTDOWN : NativeMethods.MOUSEEVENTF_RIGHTUP,
            "middle" => down ? NativeMethods.MOUSEEVENTF_MIDDLEDOWN : NativeMethods.MOUSEEVENTF_MIDDLEUP,
            _ => 0
        };
        var input = NativeMethods.Input.Mouse(0, 0, 0, flag);
        NativeMethods.SendInput(1, new[] { input }, System.Runtime.InteropServices.Marshal.SizeOf<NativeMethods.INPUT>());
    }

    private static void SendWheel(int delta)
    {
        var input = NativeMethods.Input.Mouse(0, 0, unchecked((uint)delta), NativeMethods.MOUSEEVENTF_WHEEL);
        NativeMethods.SendInput(1, new[] { input }, System.Runtime.InteropServices.Marshal.SizeOf<NativeMethods.INPUT>());
    }

    private static void SendKey(ushort vk, bool down)
    {
        var input = NativeMethods.Input.Keyboard(vk, down ? 0u : NativeMethods.KEYEVENTF_KEYUP);
        NativeMethods.SendInput(1, new[] { input }, System.Runtime.InteropServices.Marshal.SizeOf<NativeMethods.INPUT>());
    }

    private static bool TryMapKey(string code, out ushort vk)
    {
        vk = 0;
        if (code.Length == 4 && code.StartsWith("Key", StringComparison.Ordinal) && code[3] is >= 'A' and <= 'Z') { vk = (ushort)code[3]; return true; }
        if (code.Length == 6 && code.StartsWith("Digit", StringComparison.Ordinal) && code[5] is >= '0' and <= '9') { vk = (ushort)code[5]; return true; }
        if ((code.Length == 2 || code.Length == 3) && code[0] == 'F' && int.TryParse(code.AsSpan(1), out int f) && f is >= 1 and <= 12) { vk = (ushort)(0x70 + f - 1); return true; }
        vk = code switch
        {
            "Enter" => 0x0D, "Escape" => 0x1B, "Backspace" => 0x08, "Tab" => 0x09, "Space" => 0x20,
            "ArrowLeft" => 0x25, "ArrowUp" => 0x26, "ArrowRight" => 0x27, "ArrowDown" => 0x28,
            "Home" => 0x24, "End" => 0x23, "PageUp" => 0x21, "PageDown" => 0x22, "Insert" => 0x2D, "Delete" => 0x2E,
            "ShiftLeft" => 0xA0, "ShiftRight" => 0xA1, "ControlLeft" => 0xA2, "ControlRight" => 0xA3,
            "AltLeft" => 0xA4, "AltRight" => 0xA5, "CapsLock" => 0x14, "NumLock" => 0x90,
            "Minus" => 0xBD, "Equal" => 0xBB, "BracketLeft" => 0xDB, "BracketRight" => 0xDD,
            "Backslash" => 0xDC, "Semicolon" => 0xBA, "Quote" => 0xDE, "Backquote" => 0xC0,
            "Comma" => 0xBC, "Period" => 0xBE, "Slash" => 0xBF,
            _ => 0
        };
        return vk != 0;
    }

    private static bool HasExactProperties(JsonElement element, params string[] expected)
    {
        if (element.ValueKind != JsonValueKind.Object) return false;
        var actual = element.EnumerateObject().Select(p => p.Name).ToArray();
        return actual.Length == expected.Length && actual.Distinct(StringComparer.Ordinal).Count() == actual.Length && expected.All(name => actual.Contains(name, StringComparer.Ordinal));
    }

    private static string GetString(JsonElement element, string name, int min, int max)
    {
        if (!element.TryGetProperty(name, out JsonElement value) || value.ValueKind != JsonValueKind.String) throw new FormatException($"Campo {name} inválido.");
        string result = value.GetString()!;
        if (result.Length < min || result.Length > max) throw new FormatException($"Campo {name} fora dos limites.");
        return result;
    }

    private static string GetSessionId(JsonElement element, string name)
    {
        string value = GetString(element, name, 8, 128);
        if (!SessionPattern.IsMatch(value)) throw new FormatException("sessionId inválido.");
        return value;
    }

    private static int GetInt(JsonElement element, string name)
    {
        if (!element.TryGetProperty(name, out JsonElement value) || value.ValueKind != JsonValueKind.Number || !value.TryGetInt32(out int result)) throw new FormatException($"Campo {name} deve ser inteiro.");
        return result;
    }

    private static double GetFiniteDouble(JsonElement element, string name)
    {
        if (!element.TryGetProperty(name, out JsonElement value) || value.ValueKind != JsonValueKind.Number || !value.TryGetDouble(out double result) || !double.IsFinite(result)) throw new FormatException($"Campo {name} deve ser número finito.");
        return result;
    }

    private static bool GetBoolean(JsonElement element, string name)
    {
        if (!element.TryGetProperty(name, out JsonElement value) || value.ValueKind is not (JsonValueKind.True or JsonValueKind.False)) throw new FormatException($"Campo {name} deve ser booleano.");
        return value.GetBoolean();
    }

    private async Task OnUiAsync(Action action)
    {
        if (_disposed) return;
        var completion = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
        try
        {
            _dispatcher.BeginInvoke(new Action(() =>
            {
                try { action(); completion.SetResult(true); }
                catch (Exception ex) { completion.SetException(ex); }
            }));
        }
        catch (InvalidOperationException) { return; }
        await completion.Task.ConfigureAwait(false);
    }

    private static async Task<byte[]?> ReadFrameAsync(Stream stream, int maxBytes)
    {
        byte[] header = new byte[4];
        int first = await stream.ReadAsync(header.AsMemory(0, 4)).ConfigureAwait(false);
        if (first == 0) return null;
        int received = first;
        while (received < 4)
        {
            int count = await stream.ReadAsync(header.AsMemory(received, 4 - received)).ConfigureAwait(false);
            if (count == 0) throw new EndOfStreamException("Cabeçalho Native Messaging truncado.");
            received += count;
        }
        uint length = System.Buffers.Binary.BinaryPrimitives.ReadUInt32LittleEndian(header);
        if (length is 0 || length > maxBytes) throw new InvalidDataException($"Tamanho de frame inválido: {length}.");
        byte[] payload = new byte[checked((int)length)];
        received = 0;
        while (received < payload.Length)
        {
            int count = await stream.ReadAsync(payload.AsMemory(received, payload.Length - received)).ConfigureAwait(false);
            if (count == 0) throw new EndOfStreamException("Payload Native Messaging truncado.");
            received += count;
        }
        return payload;
    }

    private void WriteMessage(object message)
    {
        try
        {
            byte[] payload = JsonSerializer.SerializeToUtf8Bytes(message);
            if (payload.Length is 0 or > MaxFrameBytes) throw new InvalidDataException("Resposta acima do limite de framing.");
            byte[] header = new byte[4];
            System.Buffers.Binary.BinaryPrimitives.WriteUInt32LittleEndian(header, (uint)payload.Length);
            lock (_writeLock)
            {
                _output.Write(header, 0, header.Length);
                _output.Write(payload, 0, payload.Length);
                _output.Flush();
            }
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine($"Falha ao escrever Native Messaging: {ex.GetType().Name}: {ex.Message}");
            _connected = false;
        }
    }

    protected override void ExitThreadCore()
    {
        _disposed = true;
        _leaseTimer.Stop();
        _leaseTimer.Dispose();
        _tray.Visible = false;
        _tray.Dispose();
        _dispatcher.Dispose();
        base.ExitThreadCore();
    }
}

internal static class NativeMethods
{
    internal const int SM_CXSCREEN = 0;
    internal const int SM_CYSCREEN = 1;
    internal const uint MOUSEEVENTF_MOVE = 0x0001;
    internal const uint MOUSEEVENTF_LEFTDOWN = 0x0002;
    internal const uint MOUSEEVENTF_LEFTUP = 0x0004;
    internal const uint MOUSEEVENTF_RIGHTDOWN = 0x0008;
    internal const uint MOUSEEVENTF_RIGHTUP = 0x0010;
    internal const uint MOUSEEVENTF_MIDDLEDOWN = 0x0020;
    internal const uint MOUSEEVENTF_MIDDLEUP = 0x0040;
    internal const uint MOUSEEVENTF_WHEEL = 0x0800;
    internal const uint MOUSEEVENTF_ABSOLUTE = 0x8000;
    internal const uint KEYEVENTF_KEYUP = 0x0002;

    [DllImport("user32.dll", SetLastError = true)]
    internal static extern uint SendInput(uint count, INPUT[] inputs, int size);
    [DllImport("user32.dll")]
    internal static extern int GetSystemMetrics(int index);

    [StructLayout(LayoutKind.Sequential)]
    internal struct INPUT
    {
        internal uint type;
        internal InputUnion U;
        internal static INPUT Mouse(int x, int y, uint data, uint flags) => new() { type = 0, U = new InputUnion { mi = new MOUSEINPUT { dx = x, dy = y, mouseData = data, dwFlags = flags, time = 0, dwExtraInfo = UIntPtr.Zero } } };
        internal static INPUT Keyboard(ushort vk, uint flags) => new() { type = 1, U = new InputUnion { ki = new KEYBDINPUT { wVk = vk, wScan = 0, dwFlags = flags, time = 0, dwExtraInfo = UIntPtr.Zero } } };
    }

    [StructLayout(LayoutKind.Explicit)]
    internal struct InputUnion
    {
        [FieldOffset(0)] internal MOUSEINPUT mi;
        [FieldOffset(0)] internal KEYBDINPUT ki;
    }

    [StructLayout(LayoutKind.Sequential)]
    internal struct MOUSEINPUT
    {
        internal int dx;
        internal int dy;
        internal uint mouseData;
        internal uint dwFlags;
        internal uint time;
        internal UIntPtr dwExtraInfo;
    }

    [StructLayout(LayoutKind.Sequential)]
    internal struct KEYBDINPUT
    {
        internal ushort wVk;
        internal ushort wScan;
        internal uint dwFlags;
        internal uint time;
        internal UIntPtr dwExtraInfo;
    }
}
