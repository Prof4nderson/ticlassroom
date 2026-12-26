import React, { useState, useEffect, useRef, useCallback } from "react";
import { ChatWebSocket } from "../services/websocket";
import { ChatMessage, Aula, Usuario } from "../types";
import {
  Send,
  Image,
  Paperclip,
  FileText,
  Download,
  Code,
  Bot,
  Users,
  UserRound,
  Clock,
  Trophy,
  LogOut,
  Reply,
  X,
  PlayCircle,
  StopCircle,
  BookOpen,
  Megaphone,
  Monitor,
  Maximize2,
  FolderOpen,
  ClipboardList,
  Loader2,
} from "lucide-react";
import DirectToast from "./DirectToast";
import RagDocumentManager from "./RagDocumentManager";
import AssessmentCenter from "./AssessmentCenter";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { formatTimeRio, parseDateTimeInRio } from "../utils/timezone.ts";

interface ChatRoomProps {
  aula: Aula;
  user: Usuario;
  onLeave: () => void;
}

const AuthenticatedImage: React.FC<{ url: string; alt: string; className?: string }> = ({
  url,
  alt,
  className,
}) => {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    api
      .get(url, { responseType: "blob" })
      .then((response) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(response.data);
        setSrc(objectUrl);
      })
      .catch(() => setSrc(null));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  return src ? (
    <img src={src} alt={alt} className={className} />
  ) : (
    <div className="p-4 text-xs txt-faint">Carregando imagem…</div>
  );
};

const mensagemErroAcao = (error: any, fallback: string) =>
  error?.response?.status === 401
    ? "Sua autenticação expirou. Entre novamente e repita a ação."
    : error?.response?.data?.message || fallback;

type ParsedCode = { codigo: string; linguagem: string; textoAntes: string; textoDepois: string };

const detectarLinguagem = (codigo: string): string => {
  const texto = codigo.trim();
  if (!texto) return "texto";
  try {
    if (/^(\{|\[)/.test(texto)) {
      JSON.parse(texto);
      return "json";
    }
  } catch {
    /* não é JSON válido */
  }
  if (/^\s*FROM\s+\S+/im.test(texto) && /^(RUN|CMD|ENTRYPOINT|WORKDIR|COPY|EXPOSE)\b/im.test(texto))
    return "dockerfile";
  if (/^\s*(resource|provider|terraform)\s+"/im.test(texto)) return "terraform";
  if (/<!doctype\s+html|<html[\s>]|<body[\s>]/i.test(texto)) return "html";
  if (/\b(SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|CREATE\s+TABLE|DELETE\s+FROM)\b/i.test(texto))
    return "sql";
  if (/^\s*(package\s+main|func\s+main\s*\()/m.test(texto)) return "go";
  if (/\b(fn\s+main\s*\(|let\s+mut\s+|use\s+std::)/.test(texto)) return "rust";
  if (/\b(using\s+System;|namespace\s+\w+|Console\.WriteLine)/.test(texto)) return "csharp";
  if (
    /\b(public\s+class\s+\w+|public\s+static\s+void\s+main|System\.out\.print|import\s+java\.)/.test(
      texto,
    )
  )
    return "java";
  if (
    /\b(interface\s+\w+|type\s+\w+\s*=|:\s*(string|number|boolean)(\[|\b)|as\s+const)\b/.test(texto)
  )
    return "typescript";
  if (/\b(const|let|var)\s+\w+\s*=|=>|console\.(log|error)|function\s+\w+\s*\(/.test(texto))
    return "javascript";
  if (
    /^\s*(def\s+\w+\s*\(|class\s+\w+\s*[:(]|from\s+\w+\s+import\s+|import\s+\w+|if\s+__name__\s*==|print\s*\()/m.test(
      texto,
    )
  )
    return "python";
  if (/^\s*#!.*\b(bash|sh)\b|\b(echo|apt-get|sudo|chmod|grep|curl)\b|\$\(.*\)/m.test(texto))
    return "bash";
  if (/^\s*\w[\w.-]*:\s+[^:]|^\s*[-]\s+\w/m.test(texto) && !/[{};]/.test(texto)) return "yaml";
  if (
    /(?:[.#][\w-]+|[a-z][\w-]*)[^{}]*\{[^}]*\b(color|display|margin|padding|font-size)\s*:/i.test(
      texto,
    )
  )
    return "css";
  return "texto";
};

const extrairSnippet = (conteudo: string): ParsedCode => {
  const bloco = conteudo.match(/```([a-zA-Z0-9_+#.-]*)[^\n]*\n([\s\S]*?)```/);
  const codigo = (
    bloco ? bloco[2] : conteudo.replace(/^```[^\n]*\n?/, "").replace(/```\s*$/, "")
  ).trim();
  const inicio = bloco?.index ?? -1;
  const fim = bloco ? inicio + bloco[0].length : -1;
  const idiomaDeclarado = bloco?.[1]?.toLowerCase() || "";
  const aliases: Record<string, string> = {
    js: "javascript",
    jsx: "javascript",
    ts: "typescript",
    tsx: "typescript",
    py: "python",
    sh: "bash",
    shell: "bash",
    yml: "yaml",
    hcl: "terraform",
    docker: "dockerfile",
    cs: "csharp",
    txt: "texto",
    text: "texto",
  };
  const declarado = aliases[idiomaDeclarado] || idiomaDeclarado;
  const detectado = detectarLinguagem(codigo);
  return {
    codigo,
    linguagem: detectado !== "texto" ? detectado : declarado || "texto",
    textoAntes: bloco ? conteudo.slice(0, inicio).trim() : "",
    textoDepois: bloco ? conteudo.slice(fim).trim() : "",
  };
};

const ehSnippet = (mensagem: ChatMessage) =>
  mensagem.tipo === "CODE" ||
  /```[a-zA-Z0-9_+#.-]*[^\n]*\n[\s\S]*?```/.test(mensagem.conteudo || "");

const CONTROL_CHANNEL_LABEL = "ti-classroom-control-v1";
type IncomingControlRequest = {
  sessionId: string;
  teacherId: number;
  teacherName: string;
  expiresAt: number;
  decisionDeadline: number;
};
type ActiveControl = { sessionId: string; peerId: number; peerName: string; expiresAt: number };
type ExtensionReply = {
  resolve: (value: any) => void;
  reject: (error: Error) => void;
  timeout: number;
};
const expiryTimestamp = (value: any, fallback: number) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = Date.parse(String(value || ""));
  return Number.isFinite(parsed) ? parsed : fallback;
};

const virtualKeyCode = (code: string): number | null => {
  if (/^Key[A-Z]$/.test(code)) return code.charCodeAt(3);
  if (/^Digit[0-9]$/.test(code)) return code.charCodeAt(5);
  if (/^F([1-9]|1[0-2])$/.test(code)) return 0x6f + Number(code.slice(1));
  const map: Record<string, number> = {
    Escape: 0x1b,
    Enter: 0x0d,
    Tab: 9,
    Backspace: 8,
    Space: 0x20,
    ArrowLeft: 0x25,
    ArrowUp: 0x26,
    ArrowRight: 0x27,
    ArrowDown: 0x28,
    Insert: 0x2d,
    Delete: 0x2e,
    Home: 0x24,
    End: 0x23,
    PageUp: 0x21,
    PageDown: 0x22,
    CapsLock: 0x14,
    NumLock: 0x90,
    ShiftLeft: 0x10,
    ShiftRight: 0x10,
    ControlLeft: 0x11,
    ControlRight: 0x11,
    AltLeft: 0x12,
    AltRight: 0x12,
    Minus: 0xbd,
    Equal: 0xbb,
    BracketLeft: 0xdb,
    BracketRight: 0xdd,
    Backslash: 0xdc,
    Semicolon: 0xba,
    Quote: 0xde,
    Backquote: 0xc0,
    Comma: 0xbc,
    Period: 0xbe,
    Slash: 0xbf,
  };
  return map[code] ?? null;
};

const CodeSnippet: React.FC<{ content: string }> = ({ content }) => {
  const snippet = extrairSnippet(content);
  return (
    <>
      {snippet.textoAntes && <FormattedText text={snippet.textoAntes} />}
      <div className="my-2 overflow-hidden rounded-xl border border-cyan-300/15 bg-slate-950/80">
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] text-cyan-100/80">
          <span className="flex items-center gap-1.5">
            <Code className="h-3.5 w-3.5" />
            {snippet.linguagem} · detectada
          </span>
          <span>snippet</span>
        </div>
        <pre className="max-h-96 overflow-auto p-3 text-xs leading-relaxed text-slate-100">
          <code>{snippet.codigo}</code>
        </pre>
      </div>
      {snippet.textoDepois && <FormattedText text={snippet.textoDepois} />}
    </>
  );
};

/**
 * Formata o texto das mensagens (em especial as respostas/revisões do @Groq).
 * O modelo às vezes devolve quebras como `<br>`, `<br/>`, `<p>...</p>` literais
 * ou um bloco único condensado. Aqui convertemos tudo para quebras reais de
 * forma segura (sem dangerouslySetInnerHTML): `<br>`/`<p>` viram parágrafos,
 * títulos com `**...**` ou `1.`/`-` viram títulos/listas e o inline code fica
 * destacado. Blocos ``` são tratados pelo CodeSnippet.
 */
const limparMarcacaoHtml = (texto: string): string =>
  texto
    .replace(/\r\n?/g, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<\/?(?:p|div|section|article|li|ul|ol|h[1-6]|blockquote)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "");

const renderInline = (texto: string, keyPrefix: string): React.ReactNode[] => {
  const partes: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let ultimo = 0;
  let indice = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(texto)) !== null) {
    if (m.index > ultimo) partes.push(texto.slice(ultimo, m.index));
    const trecho = m[0];
    if (trecho.startsWith("**")) {
      partes.push(
        <strong key={`${keyPrefix}-b${indice}`} className="font-semibold text-inherit">
          {trecho.slice(2, -2)}
        </strong>,
      );
    } else {
      partes.push(
        <code
          key={`${keyPrefix}-c${indice}`}
          className="rounded bg-black/30 px-1 py-0.5 text-[12px] leading-relaxed text-cyan-100"
        >
          {trecho.slice(1, -1)}
        </code>,
      );
    }
    indice += 1;
    ultimo = m.index + trecho.length;
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo));
  return partes;
};

const FormattedText: React.FC<{ text: string }> = ({ text }) => {
  const limpo = limparMarcacaoHtml(text || "");
  const blocos = limpo
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  if (blocos.length === 0) return null;
  return (
    <div className="space-y-2 text-sm leading-relaxed break-words">
      {blocos.map((bloco, i) => {
        const linhas = bloco.split("\n").map((l) => l.trim()).filter(Boolean);
        const primeira = linhas[0] || "";
        const tituloForte = primeira.match(/^\*\*(.+)\*\*:?\.?\s*$/) || primeira.match(/^(.{3,80}:)\s*$/);
        const ehTitulo =
          tituloForte !== null &&
          linhas.length === 1 &&
          !/^[-\d]/.test(primeira) &&
          /[A-ZÀ-Ú]/.test(primeira);
        if (ehTitulo) {
          return (
            <p key={i} className="pt-1 font-semibold leading-snug">
              {renderInline(tituloForte![1], `t${i}`)}
            </p>
          );
        }
        const itensLista = linhas.filter((l) => /^(?:[-•*]\s+|\d+[.)]\s+)/.test(l));
        if (itensLista.length === Math.max(1, linhas.length) && linhas.length > 1) {
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {linhas.map((linha, j) => (
                <li key={j}>{renderInline(linha.replace(/^(?:[-•*]\s+|\d+[.)]\s+)/, ""), `li${i}-${j}`)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="whitespace-pre-wrap">
            {linhas.map((linha, j) => (
              <React.Fragment key={j}>
                {j > 0 && <br />}
                {renderInline(linha, `p${i}-${j}`)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
};

const ChatRoom: React.FC<ChatRoomProps> = ({ aula, user, onLeave }) => {
  useAuth();
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [activeScreenShares, setActiveScreenShares] = useState<Record<number, string>>({});
  const [incomingControlRequest, setIncomingControlRequest] =
    useState<IncomingControlRequest | null>(null);
  const [acceptingControl, setAcceptingControl] = useState(false);
  const [nativeControlAvailable, setNativeControlAvailable] = useState<boolean | null>(null);
  const [teacherControlStatus, setTeacherControlStatus] = useState<
    "idle" | "requested" | "awaiting" | "active"
  >("idle");
  const [controlChannelOpen, setControlChannelOpen] = useState(false);
  const [activeControl, setActiveControl] = useState<ActiveControl | null>(null);
  const [viewingScreen, setViewingScreen] = useState<{
    userId: number;
    name: string;
    stream: MediaStream | null;
    status: "connecting" | "connected" | "failed";
  } | null>(null);
  const viewingScreenRef = useRef<typeof viewingScreen>(viewingScreen);
  viewingScreenRef.current = viewingScreen;
  const [corrigindoArquivoId, setCorrigindoArquivoId] = useState<number | null>(null);
  const [revisandoCodigoId, setRevisandoCodigoId] = useState<number | null>(null);
  const [aiAgentName, setAiAgentName] = useState<"Coder" | "Groq">("Coder");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hoverProfile, setHoverProfile] = useState<{
    name: string;
    avatar?: string;
    x: number;
    y: number;
  } | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const [inputText, setInputText] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [presentes, setPresentes] = useState<Record<number, string>>({});
  const [recadoPara, setRecadoPara] = useState<{ id: number; nome: string } | null>(null);
  const [infoProfile, setInfoProfile] = useState<{
    id: number;
    nome: string;
    avatar?: string;
    tipo?: string;
    instituicao?: string;
    bio?: string;
    loading?: boolean;
  } | null>(null);
  // A sala compartilhada é o padrão para que professores e alunos recebam
  // as mesmas mensagens. A sala de professores continua disponível pelo
  // alternador, mas nunca deve ser escolhida silenciosamente.
  const [sala, setSala] = useState<"ALUNOS" | "PROFESSORES">("ALUNOS");
  const [presencaConfirmada, setPresencaConfirmada] = useState(user.tipo !== "ALUNO");
  const [confirmandoPresenca, setConfirmandoPresenca] = useState(false);
  const [showCodeEditor, setShowCodeEditor] = useState(false);
  const [uploadMode, setUploadMode] = useState<"GENERAL" | "RAG">("GENERAL");
  const [showRagDocumentManager, setShowRagDocumentManager] = useState(false);
  const [showAssessmentCenter, setShowAssessmentCenter] = useState(false);
  const [assessmentRevision, setAssessmentRevision] = useState(0);
  const [codeText, setCodeText] = useState("");
  const [codeLanguage, setCodeLanguage] = useState("bash");
  const [activeQuiz, setActiveQuiz] = useState<any>(null);
  const [quizResult, setQuizResult] = useState<any>(null);
  const [minhaResposta, setMinhaResposta] = useState<string | null>(null);
  const [feedbackQuiz, setFeedbackQuiz] = useState<{ correta: boolean; correcao?: string } | null>(
    null,
  );
  const [quizSegundos, setQuizSegundos] = useState<number | null>(null);
  const [enviandoResposta, setEnviandoResposta] = useState(false);
  const [showQuizCreator, setShowQuizCreator] = useState(false);
  const [quizForm, setQuizForm] = useState({
    pergunta: "",
    opcoes: ["", "", "", ""],
    respostaCorreta: "",
    tempoLimite: 30,
  });
  const [aulaAtual, setAulaAtual] = useState<any>(aula);
  const [showFecharAula, setShowFecharAula] = useState(false);
  const [diarioForm, setDiarioForm] = useState({ conteudoMinistrado: "", observacoes: "" });
  const ehDocente = user.tipo === "PROFESSOR" || user.tipo === "ADMIN";
  const fecharGerenciadorRag = useCallback(() => setShowRagDocumentManager(false), []);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const wsRef = useRef<ChatWebSocket | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const iceServersRef = useRef<RTCIceServer[]>([{ urls: "stun:stun.l.google.com:19302" }]);
  const screenPeersRef = useRef<Map<number, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<number, RTCIceCandidateInit[]>>(new Map());
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const screenViewerRef = useRef<HTMLDivElement>(null);
  const controlChannelsRef = useRef<Map<number, RTCDataChannel>>(new Map());
  const controlSessionRef = useRef<ActiveControl | null>(null);
  const incomingControlRef = useRef<IncomingControlRequest | null>(null);
  const extensionRepliesRef = useRef<Map<string, ExtensionReply>>(new Map());
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const pressedButtonsRef = useRef<Set<"left" | "right" | "middle">>(new Set());
  const lastMouseMoveRef = useRef(0);
  const nativeStatusRequestRef = useRef<string | null>(null);
  const teacherRequestRef = useRef<{ peerId: number; sessionId?: string } | null>(null);
  const nativeGrantedSessionRef = useRef<string | null>(null);
  const nativeGrantPeerRef = useRef<{ peerId: number; sessionId: string } | null>(null);
  const teacherControlStatusRef = useRef(teacherControlStatus);
  teacherControlStatusRef.current = teacherControlStatus;

  const carregarServidoresIce = useCallback(async () => {
    try {
      const { data } = await api.get(`/api/aulas/${aula.id}/screenshare/ice-servers`);
      if (Array.isArray(data?.iceServers) && data.iceServers.length > 0) {
        iceServersRef.current = data.iceServers;
      }
      if (!data?.relayConfigured) {
        console.warn(
          "[screen-share] TURN não configurado; a conexão depende de STUN/conexão direta.",
        );
      }
    } catch (error) {
      console.warn(
        "[screen-share] Não foi possível carregar a configuração ICE; usando STUN padrão.",
        error,
      );
    }
    return iceServersRef.current;
  }, [aula.id]);

  const makeControlRequestId = () => `control-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const postNativeControl = useCallback(
    (
      type: "STATUS" | "REQUEST_CONTROL" | "INPUT" | "REVOKE",
      payload: any = {},
      requestId = makeControlRequestId(),
    ) => {
      window.postMessage(
        { source: "ti-classroom-control", type, requestId, payload },
        window.location.origin,
      );
      return requestId;
    },
    [],
  );
  const releasePressedInputs = useCallback(() => {
    const session = controlSessionRef.current;
    const channel = session && controlChannelsRef.current.get(session.peerId);
    if (session && channel?.readyState === "open") {
      try {
        pressedKeysRef.current.forEach((code) =>
          channel.send(
            JSON.stringify({
              type: "INPUT",
              sessionId: session.sessionId,
              event: { type: "key", code, down: false },
            }),
          ),
        );
        pressedButtonsRef.current.forEach((button) =>
          channel.send(
            JSON.stringify({
              type: "INPUT",
              sessionId: session.sessionId,
              event: { type: "mouse_button", button, down: false },
            }),
          ),
        );
      } catch {
        /* conexão WebRTC pode estar fechando */
      }
    }
    pressedKeysRef.current.clear();
    pressedButtonsRef.current.clear();
  }, []);
  const clearRemoteControl = useCallback(
    (
      notifyServer = false,
      notifyNative = true,
      serverType?: "CONTROL_CANCEL" | "CONTROL_REVOKE" | "CONTROL_DENY",
    ) => {
      const session = controlSessionRef.current,
        request = incomingControlRef.current;
      const teacherRequest = teacherRequestRef.current;
      const nativeGrant = nativeGrantPeerRef.current;
      const target =
        session?.peerId ||
        request?.teacherId ||
        nativeGrant?.peerId ||
        teacherRequest?.peerId ||
        viewingScreenRef.current?.userId;
      const localSessionId = session?.sessionId || request?.sessionId || nativeGrant?.sessionId;
      const hasControlState = !!(
        session ||
        request ||
        nativeGrant ||
        teacherRequest ||
        teacherControlStatusRef.current !== "idle"
      );
      releasePressedInputs();
      if (notifyServer && target && hasControlState)
        wsRef.current?.sendScreenShareSignal(
          serverType || (session || user.tipo === "ALUNO" ? "CONTROL_REVOKE" : "CONTROL_CANCEL"),
          target,
          session?.sessionId || request?.sessionId || teacherRequest?.sessionId
            ? { sessionId: session?.sessionId || request?.sessionId || teacherRequest?.sessionId }
            : {},
        );
      if (notifyNative && user.tipo === "ALUNO" && localSessionId)
        postNativeControl("REVOKE", { sessionId: localSessionId, reason: "page_control_cleared" });
      controlSessionRef.current = null;
      incomingControlRef.current = null;
      teacherRequestRef.current = null;
      nativeGrantedSessionRef.current = null;
      nativeGrantPeerRef.current = null;
      setActiveControl(null);
      setIncomingControlRequest(null);
      setAcceptingControl(false);
      setTeacherControlStatus("idle");
    },
    [postNativeControl, releasePressedInputs, user.tipo],
  );
  const sendControlInput = useCallback((event: any) => {
    const session = controlSessionRef.current;
    if (!session || Date.now() >= session.expiresAt) return false;
    const channel = controlChannelsRef.current.get(session.peerId);
    if (!channel || channel.readyState !== "open") return false;
    channel.send(JSON.stringify({ type: "INPUT", sessionId: session.sessionId, event }));
    return true;
  }, []);
  const requestNativeControl = useCallback(
    (payload: any) =>
      new Promise<any>((resolve, reject) => {
        const requestId = makeControlRequestId();
        const timeout = window.setTimeout(() => {
          extensionRepliesRef.current.delete(requestId);
          reject(new Error("O agente local não respondeu ao pedido de controle."));
        }, 15000);
        extensionRepliesRef.current.set(requestId, { resolve, reject, timeout });
        postNativeControl("REQUEST_CONTROL", payload, requestId);
      }),
    [postNativeControl],
  );
  const configureControlChannel = useCallback(
    (peerUserId: number, channel: RTCDataChannel) => {
      if (channel.label !== CONTROL_CHANNEL_LABEL) {
        channel.close();
        return;
      }
      controlChannelsRef.current.set(peerUserId, channel);
      channel.onopen = () => {
        if (user.tipo !== "ALUNO" && viewingScreenRef.current?.userId === peerUserId)
          setControlChannelOpen(true);
      };
      channel.onclose = () => {
        controlChannelsRef.current.delete(peerUserId);
        if (
          viewingScreenRef.current?.userId === peerUserId ||
          controlSessionRef.current?.peerId === peerUserId
        ) {
          setControlChannelOpen(false);
          clearRemoteControl(true, true);
        }
      };
      channel.onerror = () => {
        if (
          viewingScreenRef.current?.userId === peerUserId ||
          controlSessionRef.current?.peerId === peerUserId
        ) {
          setControlChannelOpen(false);
          clearRemoteControl(true, true);
        }
      };
      channel.onmessage = (event) => {
        if (user.tipo !== "ALUNO") return;
        let message: any;
        try {
          message = JSON.parse(String(event.data));
        } catch {
          return;
        }
        const session = controlSessionRef.current;
        const input = message?.event;
        const validInput =
          (input?.type === "mouse_move" &&
            Number.isFinite(input.x) &&
            input.x >= 0 &&
            input.x <= 1 &&
            Number.isFinite(input.y) &&
            input.y >= 0 &&
            input.y <= 1) ||
          (input?.type === "mouse_button" &&
            ["left", "right", "middle"].includes(input.button) &&
            typeof input.down === "boolean") ||
          (input?.type === "wheel" && Number.isFinite(input.delta)) ||
          (input?.type === "key" &&
            typeof input.code === "string" &&
            virtualKeyCode(input.code) !== null &&
            typeof input.down === "boolean");
        if (
          message?.type !== "INPUT" ||
          !session ||
          message.sessionId !== session.sessionId ||
          Date.now() >= session.expiresAt ||
          !screenStreamRef.current ||
          !validInput
        )
          return;
        postNativeControl("INPUT", { sessionId: session.sessionId, event: input });
      };
    },
    [clearRemoteControl, postNativeControl, user.tipo],
  );

  const closeScreenPeer = useCallback((peerUserId: number) => {
    const connection = screenPeersRef.current.get(peerUserId);
    if (connection) {
      connection.onicecandidate = null;
      connection.ontrack = null;
      connection.close();
      screenPeersRef.current.delete(peerUserId);
    }
    const channel = controlChannelsRef.current.get(peerUserId);
    if (channel) {
      channel.onclose = null;
      channel.close();
      controlChannelsRef.current.delete(peerUserId);
    }
    pendingIceRef.current.delete(peerUserId);
  }, []);

  const createScreenPeer = useCallback(
    (peerUserId: number, sendLocalScreen: boolean) => {
      const existing = screenPeersRef.current.get(peerUserId);
      if (existing) return existing;

      const connection = new RTCPeerConnection({ iceServers: iceServersRef.current });
      if (sendLocalScreen && screenStreamRef.current) {
        screenStreamRef.current
          .getTracks()
          .forEach((track) => connection.addTrack(track, screenStreamRef.current!));
      }
      if (user.tipo !== "ALUNO")
        connection.ondatachannel = (event) => configureControlChannel(peerUserId, event.channel);
      connection.onconnectionstatechange = () => {
        if (["failed", "disconnected", "closed"].includes(connection.connectionState)) {
          setControlChannelOpen(false);
          clearRemoteControl(true, true);
          if (user.tipo !== "ALUNO")
            setViewingScreen((current) =>
              current?.userId === peerUserId ? { ...current, status: "failed" } : current,
            );
        }
      };
      connection.onicecandidate = (event) => {
        if (event.candidate) {
          wsRef.current?.sendScreenShareSignal("ICE", peerUserId, {
            candidate: event.candidate.toJSON(),
          });
        }
      };
      connection.oniceconnectionstatechange = () => {
        const state = connection.iceConnectionState;
        console.info(`[screen-share] ICE ${peerUserId}: ${state}`);
        if (user.tipo === "PROFESSOR" || user.tipo === "ADMIN") {
          if (state === "connected" || state === "completed") {
            setViewingScreen((current) =>
              current?.userId === peerUserId ? { ...current, status: "connected" } : current,
            );
          } else if (state === "failed" || state === "disconnected" || state === "closed") {
            setViewingScreen((current) =>
              current?.userId === peerUserId ? { ...current, status: "failed" } : current,
            );
          }
        }
      };
      connection.ontrack = (event) => {
        if (user.tipo === "PROFESSOR" || user.tipo === "ADMIN") {
          const stream = event.streams[0] || new MediaStream([event.track]);
          setViewingScreen((current) => ({
            userId: peerUserId,
            name: current?.name || "Aluno",
            stream,
            status: "connected",
          }));
        }
      };
      screenPeersRef.current.set(peerUserId, connection);
      return connection;
    },
    [clearRemoteControl, configureControlChannel, user.tipo],
  );

  const stopScreenShare = useCallback(() => {
    clearRemoteControl(true, true);
    wsRef.current?.sendScreenShareSignal("STOP");
    screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenStreamRef.current = null;
    screenPeersRef.current.forEach((connection) => connection.close());
    screenPeersRef.current.clear();
    controlChannelsRef.current.forEach((channel) => {
      channel.onclose = null;
      channel.close();
    });
    controlChannelsRef.current.clear();
    pendingIceRef.current.clear();
    setIsSharingScreen(false);
    setControlChannelOpen(false);
  }, [clearRemoteControl]);

  const handleScreenAnnouncement = useCallback(
    (event: any) => {
      if (user.tipo !== "PROFESSOR" && user.tipo !== "ADMIN") return;
      const userId = Number(event?.userId);
      if (!userId || !event?.type) return;
      if (event.type === "START") {
        setActiveScreenShares((current) => ({
          ...current,
          [userId]: event.userName || `Aluno ${userId}`,
        }));
      } else if (event.type === "STOP") {
        setActiveScreenShares((current) => {
          const next = { ...current };
          delete next[userId];
          return next;
        });
        closeScreenPeer(userId);
        setViewingScreen((current) => (current?.userId === userId ? null : current));
      }
    },
    [closeScreenPeer, user.tipo],
  );

  const handleScreenSignal = useCallback(
    async (signal: any) => {
      if (Number(signal?.aulaId) !== Number(aula.id)) return;
      if (signal?.type === "CORRECTION_RESULT") {
        const idCorrecao = -Math.abs(Number(signal.id) || Date.now());
        setMessages((current) =>
          current.some((message) => message.id === idCorrecao)
            ? current
            : [
                ...current,
                {
                  id: idCorrecao,
                  conteudo: `Correção do arquivo ${signal.arquivo || ""}:\n\n${signal.conteudo || "Não foi possível gerar a correção."}`,
                  tipo: "TEXT",
                  usuarioNome: signal.usuarioNome || "Correção automática",
                  usuarioId: 0,
                  usuarioTipo: "AI",
                  criadoEm: signal.criadoEm || new Date().toISOString(),
                } as ChatMessage,
              ],
        );
        setIsAiThinking(false);
        return;
      }
      if (signal?.type === "ACTIVE_LIST" && (user.tipo === "PROFESSOR" || user.tipo === "ADMIN")) {
        const users = signal.users || {};
        setActiveScreenShares(
          Object.fromEntries(Object.entries(users).map(([id, name]) => [Number(id), String(name)])),
        );
        return;
      }

      const eAluno = user.tipo === "ALUNO";
      const eProfessor = user.tipo === "PROFESSOR" || user.tipo === "ADMIN";
      const controlSessionId = String(signal?.sessionId ?? signal?.payload?.sessionId ?? "");
      if (signal.type === "CONTROL_REQUEST" && eAluno) {
        if (!controlSessionId) return;
        const request: IncomingControlRequest = {
          sessionId: controlSessionId,
          teacherId: Number(signal.fromUserId),
          teacherName: signal.fromUserName || "Professor",
          expiresAt: expiryTimestamp(signal.payload?.expiresAt, Date.now() + 300000),
          decisionDeadline: Date.now() + 60000,
        };
        incomingControlRef.current = request;
        setIncomingControlRequest(request);
        return;
      }
      if (signal.type === "CONTROL_REQUEST_SENT" && eProfessor) {
        teacherRequestRef.current = {
          peerId: Number(viewingScreenRef.current?.userId || signal.targetUserId),
          sessionId: controlSessionId || undefined,
        };
        setTeacherControlStatus("awaiting");
        toast("Pedido de controle enviado; aguardando consentimento do aluno.");
        return;
      }
      if (signal.type === "CONTROL_ACTIVE" && controlSessionId) {
        if (eAluno && nativeGrantedSessionRef.current !== controlSessionId) return;
        if (eProfessor && !teacherRequestRef.current && !controlSessionRef.current) return;
        if (
          eProfessor &&
          teacherRequestRef.current?.sessionId &&
          teacherRequestRef.current.sessionId !== controlSessionId
        )
          return;
        const peerId = eProfessor
          ? Number(viewingScreenRef.current?.userId || signal.fromUserId)
          : Number(signal.fromUserId || incomingControlRef.current?.teacherId);
        if (!peerId) return;
        const expiresAt = expiryTimestamp(
          signal.payload?.expiresAt ?? signal.expiresAt,
          Date.now() + 300000,
        );
        const session: ActiveControl = {
          sessionId: controlSessionId,
          peerId,
          peerName: eProfessor
            ? viewingScreenRef.current?.name || "Aluno"
            : incomingControlRef.current?.teacherName || signal.fromUserName || "Professor",
          expiresAt,
        };
        controlSessionRef.current = session;
        teacherRequestRef.current = null;
        nativeGrantedSessionRef.current = null;
        nativeGrantPeerRef.current = null;
        setActiveControl(session);
        incomingControlRef.current = null;
        setIncomingControlRequest(null);
        setAcceptingControl(false);
        if (eProfessor) setTeacherControlStatus("active");
        toast.success(
          eProfessor
            ? `Controle remoto ativo em ${session.peerName}.`
            : `${session.peerName} está controlando sua tela.`,
        );
        return;
      }
      if (
        ["CONTROL_DENIED", "CONTROL_REQUEST_CANCELED", "CONTROL_REVOKED", "CONTROL_ERROR"].includes(
          signal.type,
        )
      ) {
        const revokedSessionId =
          controlSessionId ||
          controlSessionRef.current?.sessionId ||
          incomingControlRef.current?.sessionId;
        if (eAluno && revokedSessionId)
          postNativeControl("REVOKE", { sessionId: revokedSessionId, reason: "server_revoked" });
        clearRemoteControl(false, false);
        if (signal.type === "CONTROL_ERROR")
          toast.error(
            signal.payload?.message ||
              signal.message ||
              "Não foi possível habilitar o controle remoto.",
          );
        else if (signal.type === "CONTROL_DENIED") toast("O pedido de controle foi negado.");
        else if (signal.type === "CONTROL_REQUEST_CANCELED")
          toast("O pedido de controle foi cancelado.");
        else toast("O controle remoto foi revogado.");
        return;
      }
      const peerUserId = Number(signal?.fromUserId);
      if (!peerUserId) return;

      try {
        if (signal.type === "VIEWER_JOIN" && eAluno && screenStreamRef.current) {
          await carregarServidoresIce();
          closeScreenPeer(peerUserId);
          const connection = createScreenPeer(peerUserId, true);
          configureControlChannel(peerUserId, connection.createDataChannel(CONTROL_CHANNEL_LABEL));
          const offer = await connection.createOffer();
          await connection.setLocalDescription(offer);
          if (
            !wsRef.current?.sendScreenShareSignal("OFFER", peerUserId, {
              description: connection.localDescription,
            })
          ) {
            throw new Error("WebSocket de sinalização desconectado ao enviar oferta.");
          }
          return;
        }
        if (signal.type === "VIEWER_LEAVE" && eAluno) {
          closeScreenPeer(peerUserId);
          return;
        }
        if (signal.type === "OFFER" && eProfessor) {
          const connection = createScreenPeer(peerUserId, false);
          setViewingScreen({
            userId: peerUserId,
            name: signal.fromUserName || "Aluno",
            stream: null,
            status: "connecting",
          });
          await connection.setRemoteDescription(
            new RTCSessionDescription(signal.payload?.description),
          );
          const queued = pendingIceRef.current.get(peerUserId) || [];
          for (const candidate of queued)
            await connection.addIceCandidate(new RTCIceCandidate(candidate));
          pendingIceRef.current.delete(peerUserId);
          const answer = await connection.createAnswer();
          await connection.setLocalDescription(answer);
          if (
            !wsRef.current?.sendScreenShareSignal("ANSWER", peerUserId, {
              description: connection.localDescription,
            })
          ) {
            throw new Error("WebSocket de sinalização desconectado ao enviar resposta.");
          }
          return;
        }
        if (signal.type === "ANSWER" && eAluno) {
          const connection = screenPeersRef.current.get(peerUserId);
          if (!connection) return;
          await connection.setRemoteDescription(
            new RTCSessionDescription(signal.payload?.description),
          );
          const queued = pendingIceRef.current.get(peerUserId) || [];
          for (const candidate of queued)
            await connection.addIceCandidate(new RTCIceCandidate(candidate));
          pendingIceRef.current.delete(peerUserId);
          return;
        }
        if (signal.type === "ICE") {
          const candidate = signal.payload?.candidate as RTCIceCandidateInit | undefined;
          if (!candidate) return;
          const connection = screenPeersRef.current.get(peerUserId);
          if (!connection || !connection.remoteDescription) {
            const queued = pendingIceRef.current.get(peerUserId) || [];
            pendingIceRef.current.set(peerUserId, [...queued, candidate]);
          } else {
            await connection.addIceCandidate(new RTCIceCandidate(candidate));
          }
        }
      } catch (error) {
        console.error("Falha na negociação da tela compartilhada:", error);
        toast.error("Não foi possível conectar à tela compartilhada. Tente novamente.");
      }
    },
    [
      aula.id,
      carregarServidoresIce,
      clearRemoteControl,
      closeScreenPeer,
      configureControlChannel,
      createScreenPeer,
      postNativeControl,
      user.tipo,
    ],
  );

  // Helper para normalizar dados de presença em um Map/Record
  const processarPresentes = (dados: any): Record<number, string> => {
    const mapa: Record<number, string> = {};
    const lista = Array.isArray(dados) ? dados : dados?.presentes || dados;

    if (Array.isArray(lista)) {
      lista.forEach((u: any) => {
        if (u && typeof u === "object") {
          const id = u.id || u.usuarioId;
          const nome = u.nome || u.usuarioNome || u.nomeUsuario || u.userName;
          if (id && nome) mapa[id] = nome;
        }
      });
    } else if (typeof lista === "object" && lista !== null) {
      Object.entries(lista).forEach(([key, val]) => {
        if (typeof val === "string") mapa[Number(key)] = val;
        else if (val && typeof val === "object") {
          mapa[Number(key)] =
            (val as any).nome ||
            (val as any).usuarioNome ||
            (val as any).nomeUsuario ||
            `Usuário ${key}`;
        }
      });
    }
    return mapa;
  };

  useEffect(() => {
    if (user.tipo !== "ALUNO") return;
    const onNativeControlMessage = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const data = event.data;
      if (
        !data ||
        data.source !== "ti-classroom-control-extension" ||
        !["STATUS", "CONTROL_RESULT", "CONTROL_REVOKED", "ERROR"].includes(data.type)
      )
        return;
      if (data.type === "STATUS") {
        setNativeControlAvailable(
          Boolean(data.payload?.available ?? data.payload?.installed ?? data.payload?.ready),
        );
        if (nativeStatusRequestRef.current === data.requestId)
          nativeStatusRequestRef.current = null;
        return;
      }
      if (data.type === "CONTROL_RESULT") {
        const pending = extensionRepliesRef.current.get(String(data.requestId || ""));
        if (!pending) return;
        window.clearTimeout(pending.timeout);
        extensionRepliesRef.current.delete(String(data.requestId));
        pending.resolve(data.payload || {});
        return;
      }
      if (data.type === "ERROR") {
        const pending = extensionRepliesRef.current.get(String(data.requestId || ""));
        if (!pending) return;
        window.clearTimeout(pending.timeout);
        extensionRepliesRef.current.delete(String(data.requestId));
        pending.reject(
          new Error(String(data.payload?.message || "A extensão recusou o pedido de controle.")),
        );
        return;
      }
      const session = controlSessionRef.current,
        request = incomingControlRef.current,
        grant = nativeGrantPeerRef.current;
      const target = session?.peerId || request?.teacherId || grant?.peerId;
      const sessionId = session?.sessionId || request?.sessionId || grant?.sessionId;
      if (!sessionId || (data.payload?.sessionId && data.payload.sessionId !== sessionId)) return;
      if (target) wsRef.current?.sendScreenShareSignal("CONTROL_REVOKE", target, { sessionId });
      clearRemoteControl(false, false);
      toast("O agente local revogou o controle remoto.");
    };
    window.addEventListener("message", onNativeControlMessage);
    const requestId = makeControlRequestId();
    nativeStatusRequestRef.current = requestId;
    postNativeControl("STATUS", {}, requestId);
    const statusTimeout = window.setTimeout(() => {
      if (nativeStatusRequestRef.current === requestId) {
        nativeStatusRequestRef.current = null;
        setNativeControlAvailable(false);
      }
    }, 2500);
    return () => {
      window.removeEventListener("message", onNativeControlMessage);
      window.clearTimeout(statusTimeout);
      extensionRepliesRef.current.forEach((pending) => {
        window.clearTimeout(pending.timeout);
        pending.reject(new Error("Sala encerrada."));
      });
      extensionRepliesRef.current.clear();
    };
  }, [clearRemoteControl, postNativeControl, user.tipo]);

  useEffect(() => {
    if (!incomingControlRequest) return;
    const timer = window.setTimeout(
      () => {
        const current = incomingControlRef.current;
        if (!current || current.sessionId !== incomingControlRequest.sessionId) return;
        wsRef.current?.sendScreenShareSignal("CONTROL_DENY", current.teacherId, {
          sessionId: current.sessionId,
        });
        clearRemoteControl(false, true);
        toast("O pedido de controle expirou.");
      },
      Math.max(0, incomingControlRequest.decisionDeadline - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [clearRemoteControl, incomingControlRequest]);

  useEffect(() => {
    if (!activeControl) return;
    const timer = window.setTimeout(
      () => {
        if (controlSessionRef.current?.sessionId === activeControl.sessionId) {
          clearRemoteControl(true, true, "CONTROL_REVOKE");
          toast("O prazo do controle remoto terminou.");
        }
      },
      Math.max(0, activeControl.expiresAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [activeControl, clearRemoteControl]);

  // Contagem regressiva do quiz ativo
  useEffect(() => {
    if (quizSegundos === null || quizSegundos <= 0) return;
    const t = setInterval(() => {
      setQuizSegundos((v) => (v === null ? null : Math.max(0, v - 1)));
    }, 1000);
    return () => clearInterval(t);
  }, [quizSegundos]);

  // Função para desconectar e sair da sala
  const handleLeave = async () => {
    clearRemoteControl(true, true);
    if (screenStreamRef.current) stopScreenShare();
    if (viewingScreen) closeScreenViewer();
    try {
      if (aula?.id && user?.id) {
        await api
          .delete(`/api/aulas/${aula.id}/presenca`, {
            params: { usuarioId: user.id },
          })
          .catch(() => {});
      }
    } finally {
      wsRef.current?.leave();
      toast.success("Você saiu da aula");
      onLeave();
    }
  };

  // WebSocket, Presença e Carregamento do Histórico
  useEffect(() => {
    if (user?.id && user?.nome) {
      setPresentes((prev) => ({ ...prev, [user.id]: user.nome }));
    }

    const handlePresence = (data: any) => {
      const mapaAtualizado = processarPresentes(data);
      setPresentes((prev) => ({
        ...prev,
        ...mapaAtualizado,
        ...(user?.id && user?.nome ? { [user.id]: user.nome } : {}),
      }));
    };

    const handleQuiz = (data: any) => {
      if (!data?.tipo) return;

      if (data.tipo === "QUIZ_CREATED") {
        setActiveQuiz(data);
        setQuizResult(null);
        setMinhaResposta(null);
        setFeedbackQuiz(null);
        setQuizSegundos(data.tempoLimiteSegundos ?? null);
        setShowQuizCreator(false);
        toast("Novo quiz do professor!", { icon: "🎯" });
        return;
      }

      if (data.tipo === "QUIZ_RESULT") {
        setQuizResult(data);
        setActiveQuiz((prev: any) =>
          prev && prev.quizId === data.quizId ? { ...prev, ...data } : prev,
        );
        return;
      }

      if (data.tipo === "QUIZ_CLOSED") {
        setQuizResult(data);
        setQuizSegundos(0);
        setActiveQuiz((prev: any) =>
          prev && prev.quizId === data.quizId ? { ...prev, ...data, status: "FINALIZADO" } : prev,
        );
        toast("Quiz encerrado", { icon: "🏁" });
      }
    };

    const handleAssessment = (_data: any) => {
      setAssessmentRevision((value) => value + 1);
    };

    const ws = new ChatWebSocket(
      aula.id,
      (newMsg) => {
        if (
          newMsg.usuarioTipo === "AI" ||
          ["coder", "groq"].includes(newMsg.usuarioNome?.toLowerCase() || "")
        ) {
          setIsAiThinking(false);
        }
        setMessages((prev) => {
          if (
            prev.some(
              (m) =>
                m.id === newMsg.id ||
                (m.conteudo === newMsg.conteudo &&
                  m.usuarioId === newMsg.usuarioId &&
                  m.criadoEm === newMsg.criadoEm),
            )
          ) {
            return prev;
          }
          return [...prev, newMsg];
        });
      },
      handlePresence,
      handleQuiz,
      (recado) => {
        const texto = recado?.mensagem || "Você recebeu um recado do professor";
        const de = recado?.deNome ? `${recado.deNome}: ` : "";
        if (recado?.tom === "ELOGIO")
          toast.success(`${de}${texto}`, { duration: 8000, icon: "🌟" });
        else if (recado?.tom === "ATENCAO") toast(`${de}${texto}`, { duration: 9000, icon: "⚠️" });
        else toast(`${de}${texto}`, { duration: 8000, icon: "📩" });
      },
      sala,
      handleScreenAnnouncement,
      handleScreenSignal,
      handleAssessment,
    );

    wsRef.current = ws;
    ws.connect();

    const inicializarSala = async () => {
      if (!aula?.id) return;

      try {
        const resMsgs = await api.get(`/api/aulas/${aula.id}/mensagens`, { params: { sala } });
        if (Array.isArray(resMsgs.data)) {
          setMessages(resMsgs.data);
        }
      } catch (err) {
        console.warn("Histórico REST indisponível.");
      }

      if (user.tipo === "ALUNO") {
        try {
          const { data } = await api.get("/api/rag/corrigir/historico", {
            params: { aulaId: aula.id },
          });
          if (Array.isArray(data)) {
            const historico: ChatMessage[] = data.map((correcao: any) => ({
              id: -Math.abs(Number(correcao.id)),
              conteudo: `Correção do arquivo ${correcao.arquivo || ""}:\n\n${correcao.conteudo || ""}`,
              tipo: "TEXT",
              usuarioNome: correcao.usuarioNome || "Correção automática",
              usuarioId: 0,
              usuarioTipo: "AI",
              criadoEm: correcao.criadoEm,
            }));
            setMessages((current) => {
              const existentes = new Set(current.map((message) => message.id));
              return [
                ...current,
                ...historico.filter((message) => !existentes.has(message.id)),
              ].sort(
                (a, b) =>
                  (parseDateTimeInRio(a.criadoEm)?.getTime() ?? 0) -
                  (parseDateTimeInRio(b.criadoEm)?.getTime() ?? 0),
              );
            });
          }
        } catch (err) {
          console.warn("Histórico privado de correções indisponível.");
        }
      }

      if (user.tipo === "ALUNO") {
        try {
          const { data } = await api.get(`/api/aulas/${aula.id}/presenca-verificar`);
          setPresencaConfirmada(Boolean(data));
        } catch {
          setPresencaConfirmada(false);
        }
      }

      try {
        const resPresenca = await api.get(`/api/aulas/${aula.id}/presentes`);
        if (resPresenca?.data) {
          const mapaApi = processarPresentes(resPresenca.data);
          setPresentes((prev) => ({
            ...prev,
            ...mapaApi,
            [user.id]: user.nome,
          }));
        }
      } catch (err) {
        console.warn("Busca de presentes via REST falhou. Mantendo presença local.");
      }
    };

    inicializarSala();

    return () => {
      ws.leave();
    };
  }, [aula.id, user.id, user.nome, sala, handleScreenAnnouncement, handleScreenSignal]);

  useEffect(
    () => () => {
      clearRemoteControl(true, true);
    },
    [clearRemoteControl],
  );

  // AuthContext persiste o JWT novo antes de publicar o evento. Reutilizamos a mesma
  // instância ChatWebSocket; connect() lê a credencial atual do localStorage.
  useEffect(() => {
    const reconnectWithCurrentToken = () => {
      const websocket = wsRef.current;
      if (!websocket) return;
      websocket.leave();
      websocket.connect();
    };
    window.addEventListener("auth:token-updated", reconnectWithCurrentToken);
    return () => window.removeEventListener("auth:token-updated", reconnectWithCurrentToken);
  }, []);

  const confirmarPresenca = async () => {
    setConfirmandoPresenca(true);
    try {
      await api.post(`/api/aulas/${aula.id}/presenca`);
      setPresencaConfirmada(true);
      toast.success("Presença confirmada nesta aula!");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Não foi possível confirmar a presença");
    } finally {
      setConfirmandoPresenca(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const video = remoteVideoRef.current;
    if (!video) return;
    video.srcObject = viewingScreen?.stream || null;
    if (viewingScreen?.stream) void video.play().catch(() => {});
  }, [viewingScreen?.stream]);

  useEffect(() => {
    if (!viewingScreen || viewingScreen.status !== "connecting") return;
    const peerId = viewingScreen.userId;
    const timeout = window.setTimeout(() => {
      setViewingScreen((current) =>
        current?.userId === peerId && current.status === "connecting"
          ? { ...current, status: "failed" }
          : current,
      );
    }, 20000);
    return () => window.clearTimeout(timeout);
  }, [viewingScreen?.userId, viewingScreen?.status]);

  const sendMessage = useCallback(async () => {
    if (!inputText.trim()) return;

    const textoEnviar = inputText;
    setInputText("");
    const enviado =
      wsRef.current?.sendMessage(
        textoEnviar,
        "TEXT",
        undefined,
        undefined,
        undefined,
        replyTo?.id ?? null,
      ) ?? false;
    if (!enviado) {
      setInputText(textoEnviar);
      toast.error("A conexão da sala caiu. Aguarde a reconexão antes de enviar novamente.");
      return;
    }
    setReplyTo(null);

    const mencionaGroq = /@groq\b/i.test(textoEnviar);
    const mencionaCoder = /@coder\b/i.test(textoEnviar);
    if (!mencionaGroq && !mencionaCoder) return;

    const agente = mencionaGroq ? "Groq" : "Coder";
    const endpoint = mencionaGroq ? "/api/rag/groq-chat" : "/api/rag/chat";
    setAiAgentName(agente);
    setIsAiThinking(true);
    // Segurança: se a resposta do agente nunca chegar (ex.: backend falhou
    // antes de publicar no STOMP), destrava a tela em vez de ficar preso em
    // "@Groq está pensando..." para sempre. O @Coder (Ollama local) pode
    // demorar mais; o @Groq normalmente responde em segundos.
    const limiteMs = mencionaGroq ? 90000 : 330000;
    window.setTimeout(() => {
      setIsAiThinking((pensando) => {
        if (pensando) {
          toast.error(
            `O @${agente} não respondeu a tempo. Verifique a chave/modelo do agente no backend (GROQ_API_KEY/GROQ_MODEL) e tente novamente.`,
          );
        }
        return false;
      });
    }, limiteMs);
    try {
      const perguntaLimpa = textoEnviar.replace(/@(groq|coder)\b/gi, "").trim();
      await api.post(endpoint, { mensagem: perguntaLimpa, aulaId: aula.id, sala });
    } catch (error) {
      console.error(`Erro ao consultar o agente @${agente}:`, error);
      toast.error(`O agente @${agente} não conseguiu responder no momento.`);
      setIsAiThinking(false);
    }
  }, [inputText, aula.id, sala, replyTo]);

  const solicitarCorrecao = async (file: File) => {
    if (user.tipo !== "ALUNO") return;
    const formData = new FormData();
    formData.append("file", file);
    setAiAgentName("Groq");
    setIsAiThinking(true);
    try {
      await api.post("/api/rag/corrigir", formData, { params: { aulaId: aula.id } });
      toast.success(
        "Correção solicitada ao Groq. O resultado chegará em uma mensagem privada neste chat.",
      );
    } catch (error: any) {
      setIsAiThinking(false);
      toast.error(mensagemErroAcao(error, "Não foi possível solicitar a correção deste arquivo."));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    try {
      if (uploadMode === "RAG") {
        if (!ehDocente) {
          toast.error("Somente professores podem enviar documentos para o RAG.");
          return;
        }
        formData.append("sessionId", String(aula.id));
        const toastId = toast.loading(
          "Convertendo o documento para PDF quando necessário e indexando no RAG desta aula...",
        );
        try {
          await api.post("/api/rag/upload", formData);
          toast.success(
            "Documento convertido/indexado no RAG. Ele não foi publicado como anexo no chat.",
            { id: toastId },
          );
        } catch (error: any) {
          toast.error(
            mensagemErroAcao(error, "Não foi possível converter ou indexar este documento."),
            { id: toastId },
          );
          return;
        }
        return;
      }

      const isImage = file.type.startsWith("image/");
      const response = await api.post(
        isImage ? "/api/uploads/image" : "/api/uploads/file",
        formData,
      );
      const data = response.data;
      wsRef.current?.sendMessage(
        file.name,
        isImage ? "IMAGE" : "FILE",
        data.url,
        data.nomeArquivo || file.name,
        data.mimeType || file.type,
        replyTo?.id ?? null,
      );
      setReplyTo(null);
      if (user.tipo === "ALUNO") {
        const desejaCorrecao = window.confirm(
          "Arquivo enviado ao chat. Deseja solicitar agora uma correção automática com Groq, usando o documento do exercício encontrado no RAG? A análise começa somente se você confirmar.",
        );
        if (desejaCorrecao) {
          toast.success("Buscando o exercício no RAG e preparando sua correção.");
          void solicitarCorrecao(file);
        } else {
          toast.success("Arquivo enviado ao chat. Nenhuma correção automática foi solicitada.");
        }
      } else {
        toast.success("Arquivo disponibilizado no chat para download.");
      }
    } catch (error: any) {
      console.error("Erro no upload:", error);
      toast.error(mensagemErroAcao(error, "Erro ao processar o arquivo."));
    } finally {
      e.target.value = "";
      setUploadMode("GENERAL");
    }
  };

  const baixarArquivo = async (url: string, nomeArquivo?: string | null) => {
    try {
      const response = await api.get(url, { responseType: "blob" });
      const blobUrl = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = nomeArquivo || "arquivo-compartilhado";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Erro ao baixar arquivo:", error);
      toast.error(
        mensagemErroAcao(
          error,
          "Você não tem permissão para baixar este arquivo ou ele não está mais disponível.",
        ),
      );
    }
  };

  const corrigirMensagem = async (mensagem: ChatMessage) => {
    if (!mensagem.urlMidia) return;
    const confirma = window.confirm(
      `Solicitar ao Groq uma nova correção de “${mensagem.nomeArquivo || "arquivo anexado"}” usando os critérios encontrados no RAG?`,
    );
    if (!confirma) return;
    setCorrigindoArquivoId(mensagem.id);
    try {
      const response = await api.get(mensagem.urlMidia, { responseType: "blob" });
      const arquivo = new File([response.data], mensagem.nomeArquivo || "resposta-aluno", {
        type: mensagem.mimeType || response.data.type || "application/octet-stream",
      });
      await solicitarCorrecao(arquivo);
    } catch (error: any) {
      toast.error(mensagemErroAcao(error, "Não foi possível abrir o anexo para corrigir."));
    } finally {
      setCorrigindoArquivoId(null);
    }
  };

  const avaliarCodigo = async (mensagem: ChatMessage) => {
    const snippet = extrairSnippet(mensagem.conteudo || "");
    if (!snippet.codigo) {
      toast.error("Não foi possível identificar um snippet de código nesta mensagem.");
      return;
    }
    setRevisandoCodigoId(mensagem.id);
    setAiAgentName("Groq");
    setIsAiThinking(true);
    try {
      await api.post("/api/rag/avaliar-codigo", {
        aulaId: aula.id,
        linguagem: snippet.linguagem,
        codigo: snippet.codigo,
        sala,
      });
      toast.success("Revisão enviada ao Groq; o feedback aparecerá nesta sala.");
    } catch (error: any) {
      setIsAiThinking(false);
      toast.error(mensagemErroAcao(error, "Não foi possível revisar o snippet com Groq."));
    } finally {
      setRevisandoCodigoId(null);
    }
  };

  const sendCode = () => {
    if (!codeText.trim()) return;
    const idiomaDetectado = detectarLinguagem(codeText);
    const linguagem = idiomaDetectado === "texto" ? codeLanguage : idiomaDetectado;
    setCodeLanguage(linguagem);
    const content = `\`\`\`${linguagem}\n${codeText}\n\`\`\``;
    wsRef.current?.sendMessage(content, "CODE");
    setCodeText("");
    setShowCodeEditor(false);
  };

  const openFilePicker = (mode: "GENERAL" | "RAG", accept: string) => {
    setUploadMode(mode);
    if (fileInputRef.current) {
      fileInputRef.current.accept = accept;
      fileInputRef.current.click();
    }
  };

  const sendScreenshot = () => openFilePicker("GENERAL", "image/*");

  const startScreenShare = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      toast.error(
        "Compartilhamento de tela exige um navegador desktop compatível e uma conexão HTTPS segura.",
      );
      return;
    }
    try {
      toast(
        "Para controle remoto preciso, compartilhe o monitor principal inteiro (não guia nem janela). A janela ainda pode ser compartilhada para visualização, mas o ponteiro pode não coincidir.",
        {
          duration: 9000,
          icon: "ⓘ",
        },
      );
      const displayOptions = {
        video: true,
        audio: false,
        preferCurrentTab: false,
        selfBrowserSurface: "exclude",
        monitorTypeSurfaces: "include",
        surfaceSwitching: "include",
      } as DisplayMediaStreamOptions;
      const stream = await navigator.mediaDevices.getDisplayMedia(displayOptions);
      screenStreamRef.current = stream;
      setIsSharingScreen(true);
      if (!wsRef.current?.sendScreenShareSignal("START")) {
        stream.getTracks().forEach((track) => track.stop());
        screenStreamRef.current = null;
        setIsSharingScreen(false);
        toast.error(
          "O chat perdeu a conexão de sinalização. Recarregue a sala e tente compartilhar novamente.",
        );
        return;
      }
      const track = stream.getVideoTracks()[0];
      const surface = track?.getSettings().displaySurface;
      if (surface === "browser") {
        toast(
          "Você compartilhou uma guia. Pare e escolha “Janela” ou “Tela inteira” para mostrar a IDE.",
          { duration: 10000 },
        );
      } else if (surface === "window" || surface === "monitor") {
        toast.success(
          surface === "window"
            ? "Janela da IDE compartilhada com o professor."
            : "Tela inteira compartilhada com o professor.",
        );
      }
      console.info("[screen-share] source:", surface || "unknown");
      if (track) track.onended = () => stopScreenShare();
    } catch (error: any) {
      if (error?.name !== "NotAllowedError" && error?.name !== "AbortError") {
        toast.error("Não foi possível iniciar o compartilhamento da tela.");
      }
    }
  };

  const requestScreenShare = async (studentId: number, name: string) => {
    if (!activeScreenShares[studentId]) return;
    await carregarServidoresIce();
    setControlChannelOpen(false);
    closeScreenPeer(studentId);
    setViewingScreen({ userId: studentId, name, stream: null, status: "connecting" });
    if (!wsRef.current?.sendScreenShareSignal("VIEWER_JOIN", studentId)) {
      setViewingScreen({ userId: studentId, name, stream: null, status: "failed" });
      toast.error("O chat perdeu a conexão de sinalização. Recarregue a sala e tente novamente.");
    }
  };

  const requestRemoteControl = () => {
    if (
      !viewingScreen ||
      viewingScreen.status !== "connected" ||
      !controlChannelOpen ||
      activeControl
    )
      return;
    teacherRequestRef.current = { peerId: viewingScreen.userId };
    setTeacherControlStatus("requested");
    if (
      !wsRef.current?.sendScreenShareSignal("CONTROL_REQUEST", viewingScreen.userId, {
        leaseSeconds: 300,
      })
    ) {
      teacherRequestRef.current = null;
      setTeacherControlStatus("idle");
      toast.error("Não foi possível enviar o pedido de controle.");
    }
  };
  const cancelRemoteControl = () => clearRemoteControl(true, false, "CONTROL_CANCEL");
  const revokeRemoteControl = () => clearRemoteControl(true, true, "CONTROL_REVOKE");
  const acceptControlRequest = async () => {
    const request = incomingControlRef.current;
    if (!request || Date.now() >= request.decisionDeadline) return;
    const sharedSurface = screenStreamRef.current
      ?.getVideoTracks()[0]
      ?.getSettings().displaySurface;
    if (sharedSurface !== "monitor") {
      wsRef.current?.sendScreenShareSignal("CONTROL_DENY", request.teacherId, {
        sessionId: request.sessionId,
      });
      clearRemoteControl(false, false);
      toast.error(
        "Para controlar o mouse com precisão, compartilhe o monitor principal inteiro; janelas e guias podem mapear o ponteiro para o local errado.",
      );
      return;
    }
    if (!nativeControlAvailable) {
      wsRef.current?.sendScreenShareSignal("CONTROL_DENY", request.teacherId, {
        sessionId: request.sessionId,
      });
      clearRemoteControl(false, true);
      toast.error(
        "Controle indisponível: instale e habilite a extensão Chrome e o agente local antes de aceitar.",
      );
      return;
    }
    setAcceptingControl(true);
    try {
      const result = await requestNativeControl({
        sessionId: request.sessionId,
        teacherName: request.teacherName.slice(0, 80),
        leaseSeconds: 300,
      });
      if (result?.granted !== true)
        throw new Error(result?.message || "O agente local não concedeu o controle.");
      nativeGrantedSessionRef.current = request.sessionId;
      nativeGrantPeerRef.current = { peerId: request.teacherId, sessionId: request.sessionId };
      if (
        !wsRef.current?.sendScreenShareSignal("CONTROL_GRANT", request.teacherId, {
          sessionId: request.sessionId,
        })
      ) {
        postNativeControl("REVOKE", {
          sessionId: request.sessionId,
          reason: "server_grant_failed",
        });
        nativeGrantedSessionRef.current = null;
        nativeGrantPeerRef.current = null;
        throw new Error("Não foi possível confirmar a concessão com o servidor.");
      }
      incomingControlRef.current = null;
      setIncomingControlRequest(null);
      toast("Consentimento local confirmado; aguardando ativação do servidor.");
    } catch (error: any) {
      wsRef.current?.sendScreenShareSignal("CONTROL_DENY", request.teacherId, {
        sessionId: request.sessionId,
      });
      postNativeControl("REVOKE", { sessionId: request.sessionId, reason: "consent_flow_failed" });
      nativeGrantedSessionRef.current = null;
      nativeGrantPeerRef.current = null;
      clearRemoteControl(false, false);
      toast.error(error?.message || "Não foi possível conceder o controle remoto.");
    } finally {
      setAcceptingControl(false);
    }
  };
  const denyControlRequest = () => {
    const request = incomingControlRef.current;
    if (!request) return;
    wsRef.current?.sendScreenShareSignal("CONTROL_DENY", request.teacherId, {
      sessionId: request.sessionId,
    });
    clearRemoteControl(false, true);
  };

  const closeScreenViewer = () => {
    if (activeControl || teacherControlStatus !== "idle")
      clearRemoteControl(true, false, activeControl ? "CONTROL_REVOKE" : "CONTROL_CANCEL");
    if (viewingScreen) {
      wsRef.current?.sendScreenShareSignal("VIEWER_LEAVE", viewingScreen.userId);
      closeScreenPeer(viewingScreen.userId);
    }
    setViewingScreen(null);
    setControlChannelOpen(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  };

  const toggleScreenFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await screenViewerRef.current?.requestFullscreen?.();
    } catch {
      toast.error("O navegador não permitiu abrir a tela em modo cheio.");
    }
  };

  const videoHasControlFocus = () => document.activeElement === remoteVideoRef.current;
  const videoPoint = (event: React.MouseEvent<HTMLVideoElement>) => {
    const video = remoteVideoRef.current;
    if (!video?.videoWidth || !video.videoHeight) return null;
    const rect = video.getBoundingClientRect();
    const scale = Math.min(rect.width / video.videoWidth, rect.height / video.videoHeight);
    const width = video.videoWidth * scale,
      height = video.videoHeight * scale;
    const left = rect.left + (rect.width - width) / 2,
      top = rect.top + (rect.height - height) / 2;
    const x = (event.clientX - left) / width,
      y = (event.clientY - top) / height;
    return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : null;
  };
  const handleRemoteMouseMove = (event: React.MouseEvent<HTMLVideoElement>) => {
    if (!activeControl || !videoHasControlFocus()) return;
    event.preventDefault();
    const now = Date.now();
    if (now - lastMouseMoveRef.current < 30) return;
    lastMouseMoveRef.current = now;
    const point = videoPoint(event);
    if (point) sendControlInput({ type: "mouse_move", ...point });
  };
  const handleRemoteMouseButton = (event: React.MouseEvent<HTMLVideoElement>, down: boolean) => {
    if (!activeControl) return;
    if (down) event.currentTarget.focus();
    if (!videoHasControlFocus()) return;
    event.preventDefault();
    const button = (["left", "middle", "right"] as const)[event.button];
    if (!button) return;
    if (down) {
      const point = videoPoint(event);
      if (!point) return;
      sendControlInput({ type: "mouse_move", ...point });
      pressedButtonsRef.current.add(button);
    } else pressedButtonsRef.current.delete(button);
    sendControlInput({ type: "mouse_button", button, down });
  };
  const handleRemoteWheel = (event: React.WheelEvent<HTMLVideoElement>) => {
    if (!activeControl || !videoHasControlFocus()) return;
    event.preventDefault();
    const delta = Math.max(-1200, Math.min(1200, Math.round(event.deltaY)));
    if (delta) sendControlInput({ type: "wheel", delta });
  };
  const handleRemoteKey = (event: React.KeyboardEvent<HTMLVideoElement>, down: boolean) => {
    if (!activeControl || !videoHasControlFocus()) return;
    event.preventDefault();
    if (
      event.code === "MetaLeft" ||
      event.code === "MetaRight" ||
      (event.code === "Delete" && event.ctrlKey && event.altKey)
    )
      return;
    if (virtualKeyCode(event.code) === null) return;
    if (down) pressedKeysRef.current.add(event.code);
    else pressedKeysRef.current.delete(event.code);
    sendControlInput({ type: "key", code: event.code, down });
  };

  const handleOptionChange = (index: number, value: string) => {
    const novasOpcoes = [...quizForm.opcoes];
    novasOpcoes[index] = value;
    setQuizForm((prev) => ({
      ...prev,
      opcoes: novasOpcoes,
      respostaCorreta:
        prev.respostaCorreta === prev.opcoes[index] || !prev.respostaCorreta
          ? value
          : prev.respostaCorreta,
    }));
  };

  const createQuiz = async () => {
    const opcoesValidas = quizForm.opcoes.map((o) => o.trim()).filter(Boolean);
    if (!quizForm.pergunta.trim() || opcoesValidas.length < 2) {
      toast.error("Preencha a pergunta e pelo menos 2 opções.");
      return;
    }
    const correta = opcoesValidas.includes(quizForm.respostaCorreta.trim())
      ? quizForm.respostaCorreta.trim()
      : opcoesValidas[0];

    const payload = {
      aulaId: aula.id,
      pergunta: quizForm.pergunta.trim(),
      opcoes: opcoesValidas,
      respostaCorreta: correta,
      tempoLimiteSegundos: quizForm.tempoLimite,
    };

    try {
      const response = await api.post("/api/quizzes", payload);
      const criado = response.data;
      setActiveQuiz({ ...criado, tipo: "QUIZ_CREATED" });
      setQuizResult(null);
      setMinhaResposta(null);
      setFeedbackQuiz(null);
      setQuizSegundos(criado?.tempoLimiteSegundos ?? quizForm.tempoLimite);
      toast.success("Quiz publicado para a turma!");
    } catch (error) {
      // fallback: o backend persiste ao receber pelo WebSocket
      wsRef.current?.createQuiz(payload.pergunta, payload.opcoes, 0);
      toast("Quiz enviado via WebSocket", { icon: "⚡" });
    }

    setShowQuizCreator(false);
    setQuizForm({ pergunta: "", opcoes: ["", "", "", ""], respostaCorreta: "", tempoLimite: 30 });
  };

  const responderQuiz = async (opcao: string) => {
    if (!activeQuiz?.quizId || minhaResposta || enviandoResposta) return;
    setEnviandoResposta(true);
    try {
      const { data } = await api.post("/api/quizzes/responder", {
        quizId: activeQuiz.quizId,
        respostaSelecionada: opcao,
      });
      setMinhaResposta(opcao);
      setFeedbackQuiz({ correta: !!data?.correta });
      if (data?.correta) toast.success("Resposta correta!");
      else toast.error("Resposta incorreta");
    } catch (error: any) {
      const msg = error?.response?.data?.erro || error?.response?.data?.message;
      toast.error(msg || "Não foi possível registrar a resposta");
    } finally {
      setEnviandoResposta(false);
    }
  };

  const finalizarQuiz = async () => {
    if (!activeQuiz?.quizId) return;
    try {
      const { data } = await api.post(`/api/quizzes/${activeQuiz.quizId}/finalizar`);
      setQuizResult(data);
      setActiveQuiz((prev: any) => ({ ...prev, ...data, status: "FINALIZADO" }));
      toast.success("Quiz finalizado");
    } catch {
      toast.error("Erro ao finalizar o quiz");
    }
  };

  const iniciarAula = async () => {
    try {
      const { data } = await api.post(`/api/diario/aula/${aula.id}/iniciar`);
      setAulaAtual((prev: any) => ({ ...prev, ...data }));
      toast.success("Aula iniciada — diário aberto");
    } catch {
      toast.error("Não foi possível iniciar a aula");
    }
  };

  const finalizarAula = async () => {
    try {
      const { data } = await api.post(`/api/diario/aula/${aula.id}/finalizar`, diarioForm);
      setAulaAtual((prev: any) => ({ ...prev, ...data }));
      setShowFecharAula(false);
      toast.success("Aula finalizada e presenças consolidadas");
    } catch {
      toast.error("Não foi possível finalizar a aula");
    }
  };

  const isProfessor = user.tipo === "PROFESSOR" || user.tipo === "ADMIN";
  const avatarDoUsuario = (id: number) =>
    messages.find((message) => String(message.usuarioId) === String(id))?.usuarioAvatar;

  return (
    <div className="flex h-screen">
      {recadoPara && (
        <DirectToast
          aulaId={aula.id as number}
          alunoId={recadoPara.id}
          alunoNome={recadoPara.nome}
          isProfessor={isProfessor}
          onClose={() => setRecadoPara(null)}
        />
      )}
      {showAssessmentCenter && (
        <AssessmentCenter
          aulaId={aula.id}
          user={user}
          refreshSignal={assessmentRevision}
          onClose={() => setShowAssessmentCenter(false)}
        />
      )}
      {viewingScreen && (
        <div
          ref={screenViewerRef}
          className="fixed inset-0 z-[100] flex flex-col bg-black/95 p-4 text-white"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <Monitor className="h-5 w-5 text-cyan-300" />
              <span className="truncate font-semibold">Tela de {viewingScreen.name}</span>
              <span className="rounded-full bg-red-500/20 px-2 py-1 text-xs text-red-200">
                {viewingScreen.status === "connected"
                  ? "Ao vivo"
                  : viewingScreen.status === "failed"
                    ? "Conexão falhou"
                    : "Conectando…"}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {controlChannelOpen && (
                <span className="rounded-full bg-emerald-500/15 px-2 py-1 text-xs text-emerald-100">
                  Canal de controle conectado
                </span>
              )}
              {viewingScreen.status === "connected" &&
                controlChannelOpen &&
                !activeControl &&
                teacherControlStatus === "idle" && (
                  <button
                    type="button"
                    onClick={requestRemoteControl}
                    className="btn-secondary border-cyan-300/30 text-cyan-100"
                    title="Solicitar controle remoto; exige que o aluno compartilhe o monitor principal inteiro e confirme no Windows"
                  >
                    Solicitar controle
                  </button>
                )}
              {teacherControlStatus === "requested" && (
                <span className="rounded-full bg-amber-400/15 px-2 py-1 text-xs text-amber-100">
                  Solicitado…
                </span>
              )}
              {teacherControlStatus === "awaiting" && (
                <>
                  <span className="rounded-full bg-amber-400/15 px-2 py-1 text-xs text-amber-100">
                    Aguardando aluno
                  </span>
                  <button
                    type="button"
                    onClick={cancelRemoteControl}
                    className="btn-secondary text-xs"
                  >
                    Cancelar pedido
                  </button>
                </>
              )}
              {activeControl && (
                <>
                  <span className="rounded-full bg-red-500/20 px-2 py-1 text-xs text-red-100">
                    Controle ativo
                  </span>
                  <button
                    type="button"
                    onClick={revokeRemoteControl}
                    className="btn-secondary border-red-300/30 text-red-100 text-xs"
                  >
                    Revogar controle
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={toggleScreenFullscreen}
                className="btn-secondary"
                title="Alternar tela cheia"
              >
                <Maximize2 className="h-4 w-4" /> Tela cheia
              </button>
              <button
                type="button"
                onClick={closeScreenViewer}
                className="icon-btn"
                title="Fechar visualização"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-black">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              tabIndex={0}
              onBlur={releasePressedInputs}
              onMouseMove={handleRemoteMouseMove}
              onMouseDown={(event) => handleRemoteMouseButton(event, true)}
              onMouseUp={(event) => handleRemoteMouseButton(event, false)}
              onMouseLeave={() => {
                if (activeControl && videoHasControlFocus()) {
                  pressedButtonsRef.current.forEach((button) =>
                    sendControlInput({ type: "mouse_button", button, down: false }),
                  );
                  pressedButtonsRef.current.clear();
                }
              }}
              onWheel={handleRemoteWheel}
              onKeyDown={(event) => handleRemoteKey(event, true)}
              onKeyUp={(event) => handleRemoteKey(event, false)}
              className={`h-full w-full object-contain ${activeControl ? "cursor-crosshair focus:outline-none" : ""}`}
            />
            {!viewingScreen.stream && viewingScreen.status !== "failed" && (
              <p className="absolute text-center text-sm text-white/70">
                Aguardando a conexão com o aluno… Confirme que ele escolheu “Janela”/“Tela inteira”
                e selecionou IntelliJ ou VS Code.
              </p>
            )}
            {viewingScreen.status === "failed" && (
              <div className="absolute max-w-lg rounded-xl border border-amber-300/30 bg-black/80 p-5 text-center">
                <p className="font-semibold text-amber-200">A conexão direta de vídeo falhou.</p>
                <p className="mt-2 text-sm text-white/75">
                  Peça ao aluno para parar e iniciar o compartilhamento de novo. Se estiverem em
                  redes diferentes ou com firewall, configure um servidor TURN para retransmitir o
                  vídeo.
                </p>
                <button
                  type="button"
                  className="btn-secondary mt-4"
                  onClick={() =>
                    viewingScreen && requestScreenShare(viewingScreen.userId, viewingScreen.name)
                  }
                >
                  Tentar conectar novamente
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Sidebar - Presentes */}
      <div className="w-64 glass-bar border-r flex flex-col">
        <div className="p-4 border-b divider">
          <h2 className="text-lg font-semibold title-glow">TI Classroom</h2>
          <div className="mt-3 w-full overflow-hidden rounded-xl border border-white/10 bg-black/10">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={`Foto de ${user.nome}`}
                className="mx-auto block h-auto w-1/2 object-contain"
              />
            ) : (
              <div className="mx-auto flex aspect-video w-1/2 items-center justify-center text-4xl font-bold neon">
                {user.nome?.slice(0, 1).toUpperCase() || <UserRound className="h-9 w-9" />}
              </div>
            )}
          </div>
        </div>
        <div className="p-4 border-b divider">
          <h3 className="text-xs font-semibold txt-dim uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 neon" />
            Presentes ({Object.keys(presentes).length})
          </h3>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {Object.entries(presentes).map(([id, nome]) => (
            <div
              key={id}
              className="relative flex items-center gap-2 px-3 py-2 rounded-xl border border-transparent hover:border-white/10 hover:bg-white/5 transition-colors"
            >
              <div className="dot-live animate-pulse" />
              <span className="text-sm txt-dim truncate">{nome}</span>
              {parseInt(id) === user.id && <span className="text-xs neon ml-auto">(você)</span>}
              {(isProfessor || user.tipo === "ALUNO") && parseInt(id) !== user.id && (
                <button
                  className="icon-btn !p-1 ml-auto order-2"
                  title={`Enviar mensagem para ${nome}`}
                  aria-label={`Enviar mensagem para ${nome}`}
                  onClick={() => setRecadoPara({ id: parseInt(id), nome: String(nome) })}
                >
                  {isProfessor ? (
                    <Megaphone className="w-3.5 h-3.5" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
              {(isProfessor || user.tipo === "ALUNO") && parseInt(id) !== user.id && (
                <button
                  className="btn-secondary !px-2 !py-1 text-[10px] ml-1 order-1"
                  title={`Ver informações de ${nome}`}
                  aria-label={`Ver informações de ${nome}`}
                  onClick={async () => {
                    const usuarioId = parseInt(id);
                    if (infoProfile?.id === usuarioId) {
                      setInfoProfile(null);
                      return;
                    }
                    setInfoProfile({
                      id: usuarioId,
                      nome: String(nome),
                      avatar: avatarDoUsuario(usuarioId),
                      loading: true,
                    });
                    try {
                      const { data } = await api.get(`/api/auth/users/${usuarioId}/summary`);
                      setInfoProfile({
                        id: usuarioId,
                        nome: data.nome || String(nome),
                        avatar: data.avatar,
                        tipo: data.tipo,
                        instituicao: data.instituicao,
                        bio: data.bio,
                      });
                    } catch {
                      setInfoProfile({
                        id: usuarioId,
                        nome: String(nome),
                        avatar: avatarDoUsuario(usuarioId),
                      });
                    }
                  }}
                >
                  <UserRound className="w-3 h-3" /> Info
                </button>
              )}
              {infoProfile?.id === parseInt(id) && (
                <div className="profile-info-card !fixed" style={{ left: 270, top: 90 }}>
                  {infoProfile.avatar ? (
                    <img src={infoProfile.avatar} alt="" className="profile-hover-avatar" />
                  ) : (
                    <div className="profile-hover-avatar profile-hover-fallback">
                      {infoProfile.nome.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-base truncate">{infoProfile.nome}</p>
                    <p className="text-xs txt-faint">
                      {infoProfile.loading
                        ? "Carregando informações…"
                        : `${infoProfile.tipo || "Usuário"}${infoProfile.instituicao ? ` · ${infoProfile.instituicao}` : ""}`}
                    </p>
                    {infoProfile.bio && (
                      <p className="mt-2 text-xs txt-dim line-clamp-3">{infoProfile.bio}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
          {Object.keys(presentes).length === 0 && (
            <p className="text-sm txt-faint text-center py-4">Ninguém presente ainda</p>
          )}
        </div>
      </div>

      {/* Chat Principal */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b divider glass-bar flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold title-glow">{aula?.titulo || "Sala de Aula"}</h2>
            <p className="text-sm txt-dim">
              {aula?.curso?.nome} {aula?.status ? `• ${aula.status}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowAssessmentCenter(true)}
              className="btn-secondary text-xs px-3 py-1.5"
              title="Preparar ou responder avaliações desta aula"
            >
              <ClipboardList className="h-4 w-4" /> Avaliações
            </button>
            {ehDocente && (
              <button
                onClick={() =>
                  setSala((atual) => (atual === "PROFESSORES" ? "ALUNOS" : "PROFESSORES"))
                }
                className="btn-secondary text-xs px-3 py-1.5"
                title="Alternar sala de conversa"
              >
                {sala === "PROFESSORES" ? "Sala dos professores" : "Sala dos alunos"}
              </button>
            )}
            <div className="flex items-center gap-2 badge-neon">
              <Clock className="w-3.5 h-3.5" />
              <span>{aula?.duracao || "0h"}</span>
            </div>

            {ehDocente &&
              aulaAtual?.status !== "EM_ANDAMENTO" &&
              aulaAtual?.status !== "FINALIZADA" && (
                <button
                  onClick={iniciarAula}
                  className="btn-primary text-xs px-3 py-1.5"
                  title="Iniciar aula"
                >
                  <PlayCircle className="w-4 h-4" />
                  Iniciar aula
                </button>
              )}

            {ehDocente && aulaAtual?.status === "EM_ANDAMENTO" && (
              <button
                onClick={() => setShowFecharAula(true)}
                className="btn-secondary text-xs px-3 py-1.5"
                title="Finalizar aula e preencher o diário"
              >
                <StopCircle className="w-4 h-4 neon-amber" />
                Finalizar aula
              </button>
            )}

            <button
              onClick={handleLeave}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 transition-all text-xs font-medium cursor-pointer"
              title="Sair da aula"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>

        {ehDocente && Object.keys(activeScreenShares).length > 0 && (
          <div className="mx-4 mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/5 p-3">
            <span className="mr-1 flex items-center gap-2 text-sm font-semibold text-cyan-100">
              <Monitor className="h-4 w-4" /> Alunos compartilhando a tela:
            </span>
            {Object.entries(activeScreenShares).map(([id, name]) => (
              <button
                key={id}
                type="button"
                onClick={() => requestScreenShare(Number(id), name)}
                className="btn-secondary text-xs"
                title={`Visualizar a tela de ${name}`}
              >
                Assistir: {name}
              </button>
            ))}
          </div>
        )}

        {!ehDocente && !presencaConfirmada && (
          <div className="mx-4 mt-4 card border-amber-300/40 bg-amber-300/10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold neon-amber">Confirme sua presença</p>
              <p className="text-sm txt-dim">
                Você entrou na sala, mas ainda não registrou presença nesta aula.
              </p>
            </div>
            <button
              onClick={confirmarPresenca}
              disabled={confirmandoPresenca}
              className="btn-primary whitespace-nowrap"
            >
              {confirmandoPresenca && <Loader2 className="w-4 h-4 animate-spin" />} Confirmar
              presença
            </button>
          </div>
        )}

        {user.tipo === "ALUNO" && activeControl && (
          <div
            className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300/40 bg-red-400/10 p-3 text-sm text-red-100"
            role="status"
          >
            <span>
              <strong>{activeControl.peerName}</strong> está controlando sua tela.
            </span>
            <button
              type="button"
              onClick={revokeRemoteControl}
              className="btn-secondary border-red-300/40 text-red-100"
            >
              Revogar agora
            </button>
          </div>
        )}
        {user.tipo === "ALUNO" && incomingControlRequest && (
          <div
            className="mx-4 mt-3 rounded-xl border border-amber-300/40 bg-amber-300/10 p-4 text-amber-50"
            role="dialog"
            aria-live="polite"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">
                  {incomingControlRequest.teacherName} solicita controlar sua tela
                </p>
                <p className="mt-1 text-sm text-amber-100/80">
                  Você tem até 60 segundos para decidir. O controle do ponteiro só funciona com o
                  monitor principal inteiro compartilhado; janela/guia pode ser apenas visualizada.
                  Ao permitir, o agente Windows também pedirá confirmação.
                </p>
                <p className="mt-1 text-xs">
                  {nativeControlAvailable
                    ? "Extensão/agente disponíveis."
                    : "Extensão Chrome e agente local não disponíveis."}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={acceptControlRequest}
                  disabled={acceptingControl || !nativeControlAvailable}
                  className="btn-primary disabled:opacity-50"
                >
                  {acceptingControl && <Loader2 className="h-4 w-4 animate-spin" />} Permitir
                  controle
                </button>
                <button
                  type="button"
                  onClick={denyControlRequest}
                  disabled={acceptingControl}
                  className="btn-secondary"
                >
                  Negar
                </button>
              </div>
            </div>
          </div>
        )}
        {user.tipo === "ALUNO" && nativeControlAvailable === false && isSharingScreen && (
          <div className="mx-4 mt-3 rounded-xl border border-slate-300/20 bg-slate-300/5 p-3 text-xs txt-dim">
            Compartilhamento continua funcionando; para controle remoto, instale/habilite a extensão
            Chrome e o agente local. A extensão não será instalada automaticamente.
          </div>
        )}

        {/* Painel do quiz ativo */}
        {activeQuiz && (
          <div className="mx-4 mt-4 p-4 quiz-panel">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 neon-violet" />
                <span className="text-sm font-semibold neon-violet">
                  Quiz {activeQuiz.professorNome ? `• ${activeQuiz.professorNome}` : ""}
                </span>
                {activeQuiz.status === "FINALIZADO" && <span className="badge-ok">encerrado</span>}
              </div>
              <div className="flex items-center gap-2">
                {quizSegundos !== null && activeQuiz.status !== "FINALIZADO" && (
                  <span className={`badge-neon ${quizSegundos === 0 ? "opacity-60" : ""}`}>
                    <Clock className="w-3.5 h-3.5" />
                    {quizSegundos}s
                  </span>
                )}
                <button
                  onClick={() => {
                    setActiveQuiz(null);
                    setQuizResult(null);
                    setFeedbackQuiz(null);
                    setMinhaResposta(null);
                  }}
                  className="icon-btn"
                  title="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <p className="mb-3 font-medium">{activeQuiz.pergunta}</p>

            <div className="space-y-2">
              {(activeQuiz.opcoes || []).map((op: string, i: number) => {
                const contagem = quizResult?.contagem?.[op] ?? 0;
                const total = quizResult?.totalRespostas ?? 0;
                const pct = total > 0 ? Math.round((contagem / total) * 100) : 0;
                const escolhida = minhaResposta === op;
                const gabarito = activeQuiz.respostaCorreta;
                const revelado = !!gabarito && (activeQuiz.status === "FINALIZADO" || ehDocente);
                const classe =
                  revelado && op === gabarito
                    ? "quiz-option quiz-option-correct"
                    : escolhida && feedbackQuiz && !feedbackQuiz.correta
                      ? "quiz-option quiz-option-wrong"
                      : escolhida && feedbackQuiz?.correta
                        ? "quiz-option quiz-option-correct"
                        : "quiz-option";

                return (
                  <div key={i} className="space-y-1">
                    <button
                      onClick={() => responderQuiz(op)}
                      disabled={
                        ehDocente ||
                        !!minhaResposta ||
                        enviandoResposta ||
                        activeQuiz.status === "FINALIZADO" ||
                        quizSegundos === 0
                      }
                      className={classe}
                    >
                      <span className="flex items-center justify-between gap-3">
                        <span>{op}</span>
                        {(ehDocente || activeQuiz.status === "FINALIZADO") && (
                          <span className="text-xs txt-dim">
                            {contagem} ({pct}%)
                          </span>
                        )}
                      </span>
                    </button>
                    {(ehDocente || activeQuiz.status === "FINALIZADO") && (
                      <div className="meter">
                        <span style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 mt-3">
              <p className="text-xs txt-dim">
                {quizResult
                  ? `${quizResult.totalRespostas} resposta(s) • ${quizResult.acertos} acerto(s) • ${quizResult.percentualAcerto}%`
                  : minhaResposta
                    ? "Resposta registrada. Aguardando a turma..."
                    : ehDocente
                      ? "Aguardando respostas da turma..."
                      : "Escolha uma opção"}
              </p>
              {ehDocente && activeQuiz.status !== "FINALIZADO" && (
                <button onClick={finalizarQuiz} className="btn-secondary text-xs px-3 py-1.5">
                  Encerrar quiz
                </button>
              )}
            </div>

            {feedbackQuiz && (
              <p className={`text-xs mt-2 ${feedbackQuiz.correta ? "neon-lime" : "text-red-400"}`}>
                {feedbackQuiz.correta ? "Você acertou!" : "Você errou essa."}
              </p>
            )}
          </div>
        )}

        {/* Finalizar aula: diário */}
        {showFecharAula && (
          <div className="mx-4 mt-4 p-4 card">
            <h4 className="text-sm font-semibold neon-amber mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Encerrar aula e registrar no diário
            </h4>
            <textarea
              className="input-field mb-2"
              rows={3}
              placeholder="Conteúdo ministrado..."
              value={diarioForm.conteudoMinistrado}
              onChange={(e) => setDiarioForm({ ...diarioForm, conteudoMinistrado: e.target.value })}
            />
            <textarea
              className="input-field mb-3"
              rows={2}
              placeholder="Observações (opcional)"
              value={diarioForm.observacoes}
              onChange={(e) => setDiarioForm({ ...diarioForm, observacoes: e.target.value })}
            />
            <p className="text-xs txt-faint mb-3">
              Ao finalizar, quem não registrou presença é marcado como ausente automaticamente.
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowFecharAula(false)} className="btn-secondary text-sm">
                Cancelar
              </button>
              <button onClick={finalizarAula} className="btn-primary text-sm">
                Finalizar aula
              </button>
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => {
            // ID de quem enviou a mensagem (busca em todas as variações possíveis)
            const autorId =
              msg.usuarioId ??
              (msg as any).usuario?.id ??
              (msg as any).usuario_id ??
              (msg as any).userId;

            // ID do usuário atualmente logado na tela (Professor ou Aluno)
            const currentUserId = user?.id ?? (user as any)?.usuarioId ?? (user as any)?.idUsuario;

            // Nome do autor
            const autorNome =
              msg.usuarioNome ||
              (msg as any).nomeUsuario ||
              (msg as any).nome ||
              (msg as any).usuario?.nome ||
              (autorId ? presentes[autorId] : null) ||
              "Usuário";

            const autorTipo =
              msg.usuarioTipo || (msg as any).tipoUsuario || (msg as any).usuario?.tipo;
            const autorAvatar = msg.usuarioAvatar || (msg as any).usuario?.avatar;

            // Comparação blindada contra diferenças de tipo ou chave
            const ehMinha =
              autorId !== undefined &&
              currentUserId !== undefined &&
              String(autorId) === String(currentUserId);

            return (
              <div
                key={msg.id || idx}
                className={`flex ${ehMinha ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                    autorTipo === "AI" ? "bubble-ai" : ehMinha ? "bubble-mine" : "bubble-other"
                  }`}
                >
                  {!ehMinha && (
                    <p
                      onMouseEnter={(event) => {
                        if (autorTipo === "AI") return;
                        if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
                        const target = event.currentTarget;
                        hoverTimerRef.current = window.setTimeout(() => {
                          const rect = target.getBoundingClientRect();
                          setHoverProfile({
                            name: autorNome,
                            avatar: autorAvatar,
                            x: Math.min(window.innerWidth - 236, rect.left),
                            y: Math.min(window.innerHeight - 150, rect.bottom + 10),
                          });
                        }, 3000);
                      }}
                      onMouseMove={(event) => {
                        if (hoverProfile?.name === autorNome)
                          setHoverProfile((current) =>
                            current
                              ? {
                                  ...current,
                                  x: Math.min(window.innerWidth - 236, event.clientX + 14),
                                  y: Math.min(window.innerHeight - 150, event.clientY + 14),
                                }
                              : current,
                          );
                      }}
                      onMouseLeave={() => {
                        if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
                        hoverTimerRef.current = null;
                        setHoverProfile(null);
                      }}
                      className={`text-xs font-medium mb-1 ${
                        autorTipo === "AI" ? "neon-violet" : "neon"
                      }`}
                    >
                      {autorTipo === "AI" ? <Bot className="w-3 h-3 inline mr-1" /> : null}
                      {autorNome}
                    </p>
                  )}

                  {msg.replyToId &&
                    (() => {
                      const origem = messages.find((item) => item.id === msg.replyToId);
                      const nomeOrigem = msg.replyToNome || origem?.usuarioNome;
                      const textoOrigem = msg.replyToConteudo ?? origem?.conteudo;
                      if (!nomeOrigem && !textoOrigem) return null;
                      return (
                        <div className="mb-2 rounded-lg border-l-2 border-cyan-300/60 bg-black/20 px-2 py-1 text-xs text-cyan-100/80">
                          <span className="font-semibold">
                            Respondendo a {nomeOrigem || "usuário"}:
                          </span>{" "}
                          {(textoOrigem || "").slice(0, 120)}
                        </div>
                      );
                    })()}
                  {msg.urlMidia && msg.tipo === "IMAGE" && (
                    <button
                      type="button"
                      onClick={() => baixarArquivo(msg.urlMidia!, msg.nomeArquivo)}
                      className="block mb-2 w-full overflow-hidden rounded-xl border border-white/10 text-left"
                    >
                      <AuthenticatedImage
                        url={msg.urlMidia}
                        alt={msg.nomeArquivo || "Imagem compartilhada"}
                        className="max-h-64 w-full object-contain bg-black/20"
                      />
                    </button>
                  )}
                  {msg.urlMidia && msg.tipo !== "IMAGE" && (
                    <button
                      type="button"
                      onClick={() => baixarArquivo(msg.urlMidia!, msg.nomeArquivo)}
                      className="mb-2 flex w-full items-center gap-3 rounded-xl border border-white/10 bg-black/15 px-3 py-2 text-left text-sm hover:bg-black/25"
                    >
                      <FileText className="h-5 w-5 shrink-0 neon" />
                      <span className="min-w-0 flex-1 truncate">
                        {msg.nomeArquivo || msg.conteudo || "Arquivo compartilhado"}
                      </span>
                      <Download className="h-4 w-4 shrink-0 opacity-70" />
                    </button>
                  )}
                  {msg.conteudo && msg.conteudo !== msg.nomeArquivo && !ehSnippet(msg) && (
                    <FormattedText text={msg.conteudo} />
                  )}
                  {msg.conteudo && ehSnippet(msg) && <CodeSnippet content={msg.conteudo} />}
                  {ehSnippet(msg) && (
                    <button
                      type="button"
                      onClick={() => avaliarCodigo(msg)}
                      disabled={revisandoCodigoId === msg.id}
                      className="mt-2 flex items-center gap-1 rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-2 py-1 text-[11px] text-cyan-100 hover:bg-cyan-300/20 disabled:opacity-50"
                      title="Envia o snippet ao Groq para revisão sem alegar compilação ou execução."
                    >
                      {revisandoCodigoId === msg.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Bot className="h-3 w-3" />
                      )}
                      Avaliar e corrigir com Groq
                    </button>
                  )}
                  {user.tipo === "ALUNO" && ehMinha && msg.tipo === "FILE" && msg.urlMidia && (
                    <button
                      type="button"
                      onClick={() => corrigirMensagem(msg)}
                      disabled={corrigindoArquivoId === msg.id}
                      className="mt-2 flex items-center gap-1 rounded-lg border border-violet-300/20 bg-violet-300/10 px-2 py-1 text-[11px] text-violet-100 hover:bg-violet-300/20 disabled:opacity-50"
                      title="Solicitar novamente a correção com base no documento do exercício no RAG"
                    >
                      {corrigindoArquivoId === msg.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Bot className="h-3 w-3" />
                      )}
                      Corrigir
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setReplyTo(msg)}
                    className="mt-2 flex items-center gap-1 text-[11px] opacity-70 transition-opacity hover:opacity-100"
                    title="Responder a esta mensagem"
                  >
                    <Reply className="h-3 w-3" /> Responder
                  </button>

                  <p className={`text-xs mt-1 ${ehMinha ? "opacity-70" : "txt-faint"}`}>
                    {msg.criadoEm ? formatTimeRio(msg.criadoEm) : ""}
                  </p>
                </div>
              </div>
            );
          })}

          {hoverProfile && (
            <div
              className="profile-hover-card"
              style={{ left: hoverProfile.x, top: hoverProfile.y }}
              role="status"
            >
              {hoverProfile.avatar ? (
                <img src={hoverProfile.avatar} alt="" className="profile-hover-avatar" />
              ) : (
                <div className="profile-hover-avatar profile-hover-fallback">
                  {hoverProfile.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <p className="font-semibold text-sm">{hoverProfile.name}</p>
                <p className="text-[11px] txt-faint">Aluno da turma</p>
              </div>
            </div>
          )}
          {isAiThinking && (
            <div className="flex justify-start">
              <div className="bubble-ai max-w-[70%] rounded-2xl px-4 py-3 flex items-center gap-2">
                <Bot className="w-4 h-4 neon-violet animate-spin" />
                <span className="text-xs text-purple-300">@{aiAgentName} está pensando...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 border-t divider glass-bar">
          {replyTo && (
            <div className="mb-3 flex items-start justify-between rounded-xl border border-cyan-300/20 bg-cyan-300/5 px-3 py-2 text-xs">
              <div className="min-w-0">
                <p className="font-semibold neon">
                  Respondendo a {replyTo.usuarioNome || "usuário"}
                </p>
                <p className="truncate txt-dim">{replyTo.conteudo}</p>
              </div>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="ml-2 opacity-70 hover:opacity-100"
                title="Cancelar resposta"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {showCodeEditor && (
            <div className="mb-3 p-3 glass rounded-2xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm txt-dim">Snippet de Código</span>
                <select
                  value={codeLanguage}
                  onChange={(e) => setCodeLanguage(e.target.value)}
                  className="input-field w-auto text-xs py-1"
                >
                  <option value="bash">Bash</option>
                  <option value="dockerfile">Dockerfile</option>
                  <option value="yaml">YAML</option>
                  <option value="python">Python</option>
                  <option value="java">Java</option>
                  <option value="javascript">JavaScript</option>
                  <option value="typescript">TypeScript</option>
                  <option value="sql">SQL</option>
                  <option value="json">JSON</option>
                  <option value="html">HTML</option>
                  <option value="css">CSS</option>
                  <option value="go">Go</option>
                  <option value="rust">Rust</option>
                  <option value="csharp">C#</option>
                  <option value="terraform">Terraform</option>
                  <option value="text">Texto</option>
                </select>
              </div>
              <textarea
                className="code-area"
                value={codeText}
                onChange={(e) => {
                  const value = e.target.value;
                  setCodeText(value);
                  const detectado = detectarLinguagem(value);
                  if (detectado !== "texto") setCodeLanguage(detectado);
                }}
                placeholder="Cole ou digite seu código..."
              />
              {codeText.trim() && (
                <p className="mt-1 text-[11px] txt-faint">
                  Linguagem detectada automaticamente: {detectarLinguagem(codeText)}
                </p>
              )}
              <div className="flex justify-end gap-2 mt-2">
                <button onClick={() => setShowCodeEditor(false)} className="btn-secondary text-sm">
                  Cancelar
                </button>
                <button onClick={sendCode} className="btn-primary text-sm">
                  Enviar Código
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
              accept="*/*"
            />

            <button
              onClick={() => setShowCodeEditor(!showCodeEditor)}
              className={`icon-btn ${showCodeEditor ? "icon-btn-on" : ""}`}
              title="Enviar código"
            >
              <Code className="w-5 h-5" />
            </button>

            <button onClick={sendScreenshot} className="icon-btn" title="Compartilhar imagem">
              <Image className="w-5 h-5" />
            </button>
            <button
              onClick={() => openFilePicker("GENERAL", "*/*")}
              className="icon-btn"
              title="Anexar qualquer arquivo no chat para download"
            >
              <Paperclip className="w-5 h-5" />
            </button>
            {user.tipo === "ALUNO" && (
              <button
                type="button"
                onClick={isSharingScreen ? stopScreenShare : startScreenShare}
                disabled={!presencaConfirmada && !isSharingScreen}
                className={`icon-btn ${isSharingScreen ? "icon-btn-on" : ""} disabled:cursor-not-allowed disabled:opacity-40`}
                title={
                  isSharingScreen
                    ? "Parar compartilhamento da tela"
                    : "Compartilhar janela do IntelliJ/VS Code ou tela inteira com o professor"
                }
                aria-label={
                  isSharingScreen
                    ? "Parar compartilhamento da tela"
                    : "Compartilhar tela com o professor"
                }
              >
                {isSharingScreen ? (
                  <StopCircle className="h-5 w-5 text-red-300" />
                ) : (
                  <Monitor className="h-5 w-5" />
                )}
              </button>
            )}
            {ehDocente && (
              <button
                onClick={() =>
                  openFilePicker(
                    "RAG",
                    ".pdf,.doc,.docx,.docm,.dot,.dotx,.odt,.ott,.rtf,.xls,.xlsx,.xlsm,.xlt,.ods,.ots,.csv,.ppt,.pptx,.pptm,.pps,.ppsx,.odp,.otp,.txt,.md,.markdown,.html,.htm,.xml,.fodt,.fods,.fodp",
                  )
                }
                className="icon-btn"
                title="Indexar PDF ou documento Office/OpenDocument no RAG (somente professor)"
              >
                <Bot className="w-5 h-5 neon-violet" />
              </button>
            )}
            {ehDocente && (
              <button
                type="button"
                onClick={() => setShowRagDocumentManager(true)}
                className={`btn-secondary !px-3 !py-2 text-xs whitespace-nowrap border-violet-400/30 ${showRagDocumentManager ? "icon-btn-on" : "text-violet-200"}`}
                title="Consultar, atualizar ou excluir documentos do RAG"
                aria-label="Gerenciar documentos do RAG"
              >
                <FolderOpen className="h-4 w-4" />
                <span>Gerenciar RAG</span>
              </button>
            )}

            {user.tipo === "PROFESSOR" && (
              <button
                onClick={() => setShowQuizCreator((v) => !v)}
                className={`icon-btn ${showQuizCreator ? "icon-btn-on" : ""}`}
                title="Criar quiz"
              >
                <Trophy className="w-5 h-5 neon-violet" />
              </button>
            )}

            <input
              type="text"
              className="input-field flex-1"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
              placeholder="Digite @Coder ou @Groq para perguntar... (Enter para enviar)"
            />

            <button onClick={sendMessage} className="btn-primary p-2.5">
              <Send className="w-4 h-4" />
            </button>
          </div>

          {/* Criação de quiz (professor) */}
          {showQuizCreator && ehDocente && (
            <div className="mt-3 p-4 quiz-panel">
              <h4 className="text-sm font-semibold neon-violet mb-3">Criar quiz</h4>
              <input
                className="input-field mb-2"
                placeholder="Pergunta..."
                value={quizForm.pergunta}
                onChange={(e) => setQuizForm({ ...quizForm, pergunta: e.target.value })}
              />
              {quizForm.opcoes.map((op, i) => (
                <div key={i} className="flex items-center gap-2 mb-2">
                  <input
                    type="radio"
                    name="respostaCorreta"
                    className="accent-current"
                    checked={!!op.trim() && quizForm.respostaCorreta === op}
                    onChange={() => setQuizForm({ ...quizForm, respostaCorreta: op })}
                    title="Marcar como resposta correta"
                  />
                  <input
                    type="text"
                    className="input-field"
                    placeholder={`Opção ${i + 1}`}
                    value={op}
                    onChange={(e) => handleOptionChange(i, e.target.value)}
                  />
                </div>
              ))}
              <p className="text-xs txt-faint mb-3">Marque o círculo da alternativa correta.</p>
              <div className="flex items-center gap-2 mb-3">
                <label className="text-sm txt-dim">Tempo (seg):</label>
                <input
                  type="number"
                  className="input-field w-24 py-1"
                  value={quizForm.tempoLimite}
                  onChange={(e) =>
                    setQuizForm({ ...quizForm, tempoLimite: parseInt(e.target.value) || 30 })
                  }
                />
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowQuizCreator(false)} className="btn-secondary text-sm">
                  Cancelar
                </button>
                <button onClick={createQuiz} className="btn-primary text-sm">
                  Publicar quiz
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showRagDocumentManager && ehDocente && (
        <RagDocumentManager aulaId={aula.id} onClose={fecharGerenciadorRag} />
      )}
    </div>
  );
};

export default ChatRoom;
