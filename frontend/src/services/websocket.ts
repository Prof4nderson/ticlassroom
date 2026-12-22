import SockJS from "sockjs-client";
import Stomp from "stompjs";
import { ChatMessage, PresenceUpdate } from "../types";

export class ChatWebSocket {
  private stompClient: Stomp.Client | null = null;
  private socket: WebSocket | null = null;
  private aulaId: number;
  private onMessage: (msg: ChatMessage) => void;
  private onPresence: (data: PresenceUpdate) => void;
  private onQuiz: (data: any) => void;
  private onRecado?: (data: any) => void;
  private onScreenShare?: (data: any) => void;
  private onScreenSignal?: (data: any) => void;
  private onAssessment?: (data: any) => void;
  private sala: "ALUNOS" | "PROFESSORES";
  private isConnecting: boolean = false;
  private shouldReconnect = true;
  private reconnectTimer: number | null = null;
  private reconnectAttempt = 0;

  constructor(
    aulaId: number,
    onMessage: (msg: ChatMessage) => void,
    onPresence: (data: PresenceUpdate) => void,
    onQuiz: (data: any) => void,
    onRecado?: (data: any) => void,
    sala: "ALUNOS" | "PROFESSORES" = "ALUNOS",
    onScreenShare?: (data: any) => void,
    onScreenSignal?: (data: any) => void,
    onAssessment?: (data: any) => void,
  ) {
    this.aulaId = aulaId;
    this.onMessage = onMessage;
    this.onPresence = onPresence;
    this.onQuiz = onQuiz;
    this.onRecado = onRecado;
    this.sala = sala;
    this.onScreenShare = onScreenShare;
    this.onScreenSignal = onScreenSignal;
    this.onAssessment = onAssessment;
  }

  connect() {
    if (this.isConnecting || this.stompClient?.connected) return;
    this.shouldReconnect = true;
    this.isConnecting = true;

    const token = localStorage.getItem("token") || "";

    const protocol = window.location.protocol === "https:" ? "https" : "http";
    const socket = new SockJS(
      `${protocol}://${window.location.host}/ws?token=${encodeURIComponent(token)}`,
    );
    this.socket = socket as any;
    this.stompClient = Stomp.over(socket);

    this.stompClient.debug = () => {};

    const headers = {
      Authorization: token ? `Bearer ${token}` : "",
    };

    this.stompClient.connect(
      headers,
      () => {
        this.isConnecting = false;
        this.reconnectAttempt = 0;
        console.log("STOMP Conectado com sucesso!");

        if (!this.stompClient) return;

        const destinoChat =
          this.sala === "PROFESSORES"
            ? `/topic/chat/${this.aulaId}/professores`
            : `/topic/chat/${this.aulaId}`;
        this.stompClient.subscribe(destinoChat, (message) => {
          if (message.body) {
            this.onMessage(JSON.parse(message.body));
          }
        });

        this.stompClient.subscribe(`/topic/presence/${this.aulaId}`, (message) => {
          if (message.body) {
            this.onPresence(JSON.parse(message.body));
          }
        });

        this.stompClient.subscribe(`/topic/quiz/${this.aulaId}`, (message) => {
          if (message.body) {
            this.onQuiz(JSON.parse(message.body));
          }
        });

        this.stompClient.subscribe(`/topic/avaliacao/${this.aulaId}`, (message) => {
          if (message.body && this.onAssessment) this.onAssessment(JSON.parse(message.body));
        });

        this.stompClient.subscribe("/user/queue/avisos", (message) => {
          if (message.body && this.onRecado) {
            this.onRecado(JSON.parse(message.body));
          }
        });

        this.stompClient.subscribe(`/topic/screenshare/${this.aulaId}`, (message) => {
          if (message.body && this.onScreenShare) this.onScreenShare(JSON.parse(message.body));
        });
        this.stompClient.subscribe("/user/queue/screenshare", (message) => {
          if (message.body && this.onScreenSignal) this.onScreenSignal(JSON.parse(message.body));
        });
        this.stompClient.subscribe("/user/queue/corrections", (message) => {
          if (message.body && this.onScreenSignal) {
            this.onScreenSignal({ ...JSON.parse(message.body), type: "CORRECTION_RESULT" });
          }
        });

        this.stompClient.send(`/app/presence/${this.aulaId}/join`);
        this.sendScreenShareSignal("LIST");
      },
      (error) => {
        this.isConnecting = false;
        console.error("Erro de conexão no WebSocket:", error);
        if (!this.shouldReconnect) return;
        const delay = Math.min(15000, 1000 * 2 ** this.reconnectAttempt);
        this.reconnectAttempt += 1;
        if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = window.setTimeout(() => {
          this.reconnectTimer = null;
          this.connect();
        }, delay);
      },
    );
  }

  sendMessage(
    conteudo: string,
    tipo: string = "TEXT",
    urlMidia?: string,
    nomeArquivo?: string,
    mimeType?: string,
    replyToId?: number | null,
  ): boolean {
    if (!this.stompClient?.connected) return false;

    const mensagem = {
      aulaId: this.aulaId,
      conteudo,
      tipo,
      urlMidia,
      nomeArquivo,
      mimeType,
      replyToId: replyToId ?? null,
      sala: this.sala,
    };
    this.stompClient.send(`/app/chat/${this.aulaId}/send`, {}, JSON.stringify(mensagem));
    return true;
  }

  sendScreenShareSignal(
    type: string,
    targetUserId?: number,
    payload?: Record<string, unknown>,
  ): boolean {
    if (!this.stompClient?.connected) return false;
    this.stompClient.send(
      `/app/screenshare/${this.aulaId}/signal`,
      {},
      JSON.stringify({
        type,
        targetUserId,
        payload: payload || {},
      }),
    );
    return true;
  }

  createQuiz(pergunta: string, opcoes: string[], quizId: number) {
    if (this.stompClient?.connected) {
      const quizData = {
        aulaId: this.aulaId,
        pergunta,
        opcoes,
        quizId,
      };
      this.stompClient.send(`/app/quiz/${this.aulaId}/create`, {}, JSON.stringify(quizData));
    }
  }

  respondQuiz(quizId: number, resposta: string) {
    if (this.stompClient?.connected) {
      const data = {
        aulaId: this.aulaId,
        quizId,
        resposta,
      };
      this.stompClient.send(`/app/quiz/${this.aulaId}/respond`, {}, JSON.stringify(data));
    }
  }

  leave() {
    this.shouldReconnect = false;
    this.isConnecting = false;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.stompClient?.connected) {
      try {
        this.stompClient.send(`/app/presence/${this.aulaId}/leave`);
      } catch (e) {
        // Ignora erros ao tentar sair
      }
    }

    if (this.stompClient) {
      try {
        const client = this.stompClient;
        this.stompClient = null;
        client.disconnect(() => {});
      } catch (e) {
        // Ignora erros ao desconectar
      }
    }

    if (this.socket) {
      try {
        this.socket.close();
      } catch (e) {
        // Ignora
      }
      this.socket = null;
    }
  }
}
