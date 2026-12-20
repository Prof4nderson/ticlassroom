import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { askAgent } from "@/lib/agent.functions";

type Message = { role: "user" | "assistant"; content: string };

/** Renderização leve de **negrito** vindo do modelo. */
function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={index} className="text-foreground">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}


const SUGGESTIONS = [
  "Por onde começo no portal?",
  "Monte uma trilha de front-end",
  "O que é um container?",
];

export default function LabsAgent() {
  const ask = useServerFn(askAgent);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Oi! Sou o LABS.AGENT. Posso indicar artigos, montar uma trilha de estudo ou explicar um conceito. O que você quer explorar?",
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const value = text.trim();
    if (!value || loading) return;
    const next = [...messages, { role: "user" as const, content: value }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const result = await ask({
        data: { messages: next.slice(-12).map((m) => ({ role: m.role, content: m.content })) },
      });
      setMessages([
        ...next,
        { role: "assistant", content: result.error ?? result.reply ?? "Sem resposta." },
      ]);
    } catch {
      setMessages([
        ...next,
        { role: "assistant", content: "Não consegui falar com o agente agora. Tente novamente." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {!open && (
        <button className="agent-fab" onClick={() => setOpen(true)} aria-label="Abrir agente de IA">
          <Bot size={16} />
          <span className="mono">labs.agent</span>
        </button>
      )}

      {open && (
        <div className="agent-panel glass" role="dialog" aria-label="Agente de IA do Labs">
          <header className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="signal-dot" />
              <span className="mono text-[11px] uppercase tracking-[.18em] text-foreground">
                labs.agent
              </span>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Fechar agente"
              className="rounded-md p-1 text-muted-foreground transition-colors duration-300 hover:text-signal"
            >
              <X size={16} />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={message.role === "user" ? "flex justify-end" : "flex justify-start"}
              >
                <div className="agent-bubble max-w-[85%]" data-role={message.role}>
                  <RichText text={message.content} />
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[.16em] text-muted-foreground">
                <Sparkles size={13} className="text-signal" /> processando sinal...
              </div>
            )}
          </div>

          {messages.length <= 1 && (
            <div className="flex flex-wrap gap-2 px-4 pb-3">
              {SUGGESTIONS.map((suggestion) => (
                <button key={suggestion} className="skin-chip" onClick={() => send(suggestion)}>
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t border-border px-3 py-3"
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Pergunte ao agente..."
              aria-label="Mensagem para o agente"
              className="min-w-0 flex-1 rounded-md bg-transparent px-2 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-magic disabled:opacity-45"
              aria-label="Enviar mensagem"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
