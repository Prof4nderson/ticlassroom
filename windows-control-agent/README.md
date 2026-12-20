# Agente Windows — TI Classroom

Host Native Messaging para Windows 10/11, .NET 8 WinForms, executado no nível do usuário (`asInvoker`) e sem listener TCP/HTTP. O protocolo é stdio Chrome: cabeçalho `uint32` little-endian seguido de JSON UTF-8, com limite de frame de 16 KiB. stdout é reservado ao protocolo; diagnósticos vão para stderr.

## Compilar e instalar (por usuário, sem admin)

1. Instale o **.NET 8 SDK** em Windows. O repositório não inclui executável compilado.
2. Carregue `../browser-extension/` como extensão sem compactação em `chrome://extensions` (ative **Modo do desenvolvedor**), e copie o ID exibido — 32 letras `a` a `p`.
3. Em PowerShell, na pasta `windows-control-agent`, compile:

   ```powershell
   .\scripts\build.ps1
   ```

4. Instale para o usuário atual, passando o ID copiado:

   ```powershell
   .\scripts\install.ps1 -ExtensionId 'abcdefghijklmnopabcdefghijklmnop'
   ```

   O instalador copia o exe para `%LOCALAPPDATA%\TIClassroomControl\agent`, cria o manifesto Native Messaging com `allowed_origins` exatamente `chrome-extension://<ID>/` e grava o caminho absoluto do manifesto em `HKCU\Software\Google\Chrome\NativeMessagingHosts\com.professoranderson.ticlassroom.control`. O host compara o primeiro argumento de origem do Chrome com o ID salvo localmente e só aceita o argumento opcional numérico `parent-window` do navegador. Recarregue a extensão ou reinicie o Chrome.

5. Para desinstalar, execute `./scripts/uninstall.ps1` em PowerShell e remova separadamente a extensão em `chrome://extensions`.

O ZIP do repositório contém somente fontes e scripts, não um `.exe` previamente assinado. A publicação requer compilar, revisar, assinar e distribuir separadamente a extensão e o executável; o aviso de segurança do Windows pode aparecer para binário não assinado.

## Autorização e comportamento

O agente começa negado/inativo. A solicitação abre um `MessageBox` Windows **Yes/No** com o nome informado pelo app e duração; **No** é o padrão. Esse nome é texto não autenticado criptograficamente: confira a identidade do professor fora de banda antes de aprovar. Enquanto ativo, o ícone da bandeja mostra estado/professor e tem ação **Revogar controle agora**. A concessão dura no máximo 300 segundos; revogação, expiração, saída do Chrome/desconexão e encerramento limpam teclas/botões mantidos e desabilitam input.

Somente eventos `SendInput` permitidos são implementados: movimento normalizado `x/y` mapeado ao monitor principal (não à área virtual), botões left/right/middle, wheel inteiro até ±1200 e um conjunto enumerado de `KeyboardEvent.code`. Para controle preciso, o aluno deve compartilhar o monitor principal inteiro; janela/guia e monitor secundário podem ser vistos, mas não são elegíveis a controle. A taxa máxima é 120 eventos/segundo, um evento por frame, frame máximo 16 KiB. O agente exige `REQUEST_CONTROL` aprovado e `sessionId` idêntico em todos os inputs; rejeita IDs diferentes, lease vencido, Win/Meta (não mapeadas) e Ctrl+Alt+Delete (qualquer lado Ctrl/Alt).

Não existe execução de comandos/processos, shell, acesso remoto a arquivos, clipboard, captura de tela, listener de rede ou elevação. Integrações de página devem limitar CSP e prevenir XSS; scripts executados na origem permitida podem tentar solicitar controle, mas não podem ultrapassar a confirmação Windows. A extensão valida a origem da página e os dois lados validam schema, tamanho e campos. O browser/usuário local permanece responsável por proteger o perfil e o diretório de instalação.
