import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { Streamdown } from "streamdown";
import { trpc } from "@/lib/trpc";

type Message = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Monte meu roteiro de full stack",
  "Quero começar por Spring Boot",
  "Explique a diferença entre API e banco",
];

export default function LabsAgent() {
  const ask = trpc.agent.ask.useMutation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Olá! Eu sou o DevPath Agent. Vou te ajudar a escolher o próximo passo sem deixar nenhum fundamento para trás. Pela trilha atual, recomendo começar pelo primeiro endpoint REST de Spring Boot. Quer seguir por aí ou prefere me contar seu objetivo?",
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const openAgent = () => setOpen(true);
    window.addEventListener("labs-agent-open", openAgent);
    return () => window.removeEventListener("labs-agent-open", openAgent);
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, ask.isPending]);

  async function send(text: string) {
    const value = text.trim();
    if (!value || ask.isPending) return;
    const next = [...messages, { role: "user" as const, content: value }];
    setMessages(next);
    setInput("");
    try {
      const result = await ask.mutateAsync({
        messages: next
          .slice(-12)
          .map(message => ({ role: message.role, content: message.content })),
      });
      setMessages([
        ...next,
        { role: "assistant", content: result.reply || "Sem resposta." },
      ]);
    } catch {
      setMessages([
        ...next,
        {
          role: "assistant",
          content:
            "Não consegui falar com o agente agora. Tente novamente em alguns instantes.",
        },
      ]);
    }
  }

  return (
    <>
      {!open && (
        <button
          className="agent-fab"
          onClick={() => setOpen(true)}
          aria-label="Abrir agente de aprendizagem"
        >
          <span className="fab-pulse" />
          <Bot size={17} />
          <span>
            <b>devpath agent</b>
            <small>seu guia de estudos</small>
          </span>
        </button>
      )}
      {open && (
        <div
          className="agent-panel surface-card"
          role="dialog"
          aria-label="Agente de aprendizagem DevPath"
        >
          <header className="agent-panel-header">
            <div className="agent-panel-name">
              <span className="agent-mini-avatar">
                <Bot size={16} />
              </span>
              <span>
                <strong>devpath agent</strong>
                <small>
                  <i /> pronto para ajudar
                </small>
              </span>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Fechar agente">
              <X size={18} />
            </button>
          </header>
          <div ref={listRef} className="agent-messages">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`agent-message ${message.role}`}
              >
                <div className="agent-message-label">
                  {message.role === "assistant" ? (
                    <>
                      <Bot size={11} /> agent
                    </>
                  ) : (
                    "você"
                  )}
                </div>
                <div className="agent-bubble">
                  <Streamdown>{message.content}</Streamdown>
                </div>
              </div>
            ))}
            {ask.isPending && (
              <div className="agent-thinking">
                <Sparkles size={14} /> pensando no melhor próximo passo...
              </div>
            )}
          </div>
          {messages.length <= 1 && (
            <div className="agent-suggestions">
              {SUGGESTIONS.map(suggestion => (
                <button key={suggestion} onClick={() => void send(suggestion)}>
                  {suggestion}
                  <ArrowMini />
                </button>
              ))}
            </div>
          )}
          <form
            className="agent-form"
            onSubmit={event => {
              event.preventDefault();
              void send(input);
            }}
          >
            <input
              value={input}
              onChange={event => setInput(event.target.value)}
              placeholder="Pergunte qualquer coisa..."
              aria-label="Mensagem para o agente"
            />
            <button
              type="submit"
              disabled={ask.isPending || !input.trim()}
              aria-label="Enviar mensagem"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

function ArrowMini() {
  return <span aria-hidden="true">↗</span>;
}
