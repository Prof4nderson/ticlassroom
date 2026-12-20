import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Hash,
  Loader2,
  MessageCircle,
  Send,
  Users,
  Video,
} from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Participant = {
  id: string;
  name: string;
  role: string;
  avatarUrl?: string | null;
  status: string;
  bio: string;
};
type ChatMessage = {
  id: number;
  participantId: string;
  text: string;
  time: string;
};

const participants: Participant[] = [
  {
    id: "marina",
    name: "Marina Costa",
    role: "Backend explorer",
    status: "estudando Spring",
    bio: "Construindo minha primeira API com Spring Boot.",
    avatarUrl: null,
  },
  {
    id: "lucas",
    name: "Lucas Neri",
    role: "Frontend builder",
    status: "em foco",
    bio: "Transformando contratos em interfaces rápidas.",
    avatarUrl: null,
  },
  {
    id: "bia",
    name: "Bia Souza",
    role: "Data learner",
    status: "no laboratório",
    bio: "Entre SQL e café, modelando dados melhores.",
    avatarUrl: null,
  },
];

const initialMessages: ChatMessage[] = [
  {
    id: 1,
    participantId: "marina",
    text: "Alguém já resolveu o desafio de injeção de dependência?",
    time: "09:41",
  },
  {
    id: 2,
    participantId: "lucas",
    text: "Sim! Separei o contrato em uma interface e ficou bem mais fácil testar.",
    time: "09:43",
  },
  {
    id: 3,
    participantId: "bia",
    text: "Vou aplicar a mesma ideia no repositório do PostgreSQL.",
    time: "09:45",
  },
];

function initials(name: string) {
  return name
    .split(" ")
    .map(part => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function TimedProfile({ participant }: { participant: Participant }) {
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const enter = () => {
    timer.current = setTimeout(() => setVisible(true), 3000);
  };
  const leave = () => {
    if (timer.current) clearTimeout(timer.current);
    setVisible(false);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={enter}
      onMouseLeave={leave}
    >
      <button
        type="button"
        className="font-semibold text-white underline decoration-white/15 underline-offset-4 transition hover:text-[var(--signal)] hover:decoration-[var(--signal)]"
      >
        {participant.name}
      </button>
      {visible && (
        <span className="profile-hover-card absolute bottom-full left-0 z-30 mb-3 w-64 rounded-2xl border border-white/15 bg-[#171a27]/95 p-4 text-left shadow-[0_20px_60px_-20px_rgba(0,0,0,.8)] backdrop-blur-xl">
          <span className="absolute -bottom-1.5 left-7 h-3 w-3 rotate-45 border-b border-r border-white/15 bg-[#171a27]" />
          <span className="flex items-center gap-3">
            <Avatar className="h-12 w-12 border border-[var(--signal)]/40">
              <AvatarImage src={participant.avatarUrl || undefined} />
              <AvatarFallback className="bg-[var(--violet)] text-white">
                {initials(participant.name)}
              </AvatarFallback>
            </Avatar>
            <span>
              <strong className="block text-sm text-white">
                {participant.name}
              </strong>
              <small className="text-[11px] text-[var(--signal)]">
                {participant.role}
              </small>
            </span>
          </span>
          <span className="mt-3 block text-xs leading-5 text-white/60">
            {participant.bio}
          </span>
          <span className="mt-3 flex items-center gap-2 text-[10px] uppercase tracking-[.12em] text-white/40">
            <i className="signal-dot" /> {participant.status}
          </span>
        </span>
      )}
    </span>
  );
}

export default function Classroom() {
  const { user, loading } = useAuth();
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");

  if (loading)
    return (
      <div className="devpath-shell flex min-h-screen items-center justify-center text-white/60">
        <Loader2 className="animate-spin" />
      </div>
    );
  if (!user)
    return (
      <div className="devpath-shell flex min-h-screen items-center justify-center px-5">
        <div className="surface-card max-w-md p-8 text-center">
          <BookOpen className="mx-auto mb-4 text-[var(--signal)]" size={30} />
          <h1 className="display text-3xl text-white">
            A sala está esperando você.
          </h1>
          <p className="mt-3 text-sm leading-6 text-white/60">
            Entre na sua conta para participar das conversas e aparecer com seu
            perfil.
          </p>
          <Button className="btn-magic mt-6" onClick={() => startLogin()}>
            Entrar para continuar
          </Button>
        </div>
      </div>
    );

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages(current => [
      ...current,
      {
        id: Date.now(),
        participantId: "me",
        text,
        time: new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ]);
    setDraft("");
  };
  const currentParticipant: Participant = {
    id: "me",
    name: user.name || "Você",
    role: "Full stack learner",
    status: "online agora",
    bio: user.bio || "Explorando a trilha DevPath.",
    avatarUrl: user.avatarUrl,
  };
  const allParticipants = [...participants, currentParticipant];
  const findParticipant = (id: string) =>
    allParticipants.find(participant => participant.id === id) ||
    currentParticipant;

  return (
    <div className="devpath-shell min-h-screen">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="grid-noise" />
      <header className="site-header">
        <div className="header-inner">
          <Link href="/" className="brand">
            <span className="brand-mark">
              <span />
            </span>
            <span className="brand-copy">
              <strong>DEVPATH</strong>
              <small>full stack java</small>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/meus-dados" className="nav-link">
              Meus dados
            </Link>
            <Link href="/" className="header-cta">
              <ArrowLeft size={15} /> voltar
            </Link>
          </div>
        </div>
      </header>
      <main className="relative z-[1] mx-auto max-w-[1200px] px-5 pb-20 pt-10 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" /> classroom // spring boot sprint
            </p>
            <h1 className="display mt-3 text-5xl font-semibold text-white sm:text-6xl">
              Sala de{" "}
              <span className="text-glow text-[var(--signal)]">aula.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/55">
              Aprenda em público, troque contexto e deixe o próximo endpoint
              mais claro.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-full border border-[var(--signal)]/20 bg-[var(--signal)]/5 px-4 py-2 text-xs text-[var(--signal)]">
            <span className="signal-dot" /> 24 pessoas conectadas
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <section className="surface-card flex min-h-[620px] flex-col overflow-visible">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--violet)]/20 text-[var(--violet-light)]">
                  <Hash size={19} />
                </div>
                <div>
                  <h2 className="font-semibold text-white">
                    spring-boot-sprint
                  </h2>
                  <p className="text-xs text-white/40">conversa da turma</p>
                </div>
              </div>
              <Video size={17} className="text-white/35" />
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              {messages.map(message => {
                const participant = findParticipant(message.participantId);
                return (
                  <article key={message.id} className="flex gap-3">
                    <Avatar className="mt-1 h-9 w-9 shrink-0">
                      <AvatarImage src={participant.avatarUrl || undefined} />
                      <AvatarFallback className="bg-[var(--violet)] text-xs text-white">
                        {initials(participant.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2 text-xs">
                        <TimedProfile participant={participant} />
                        <span className="text-white/30">{message.time}</span>
                      </div>
                      <p className="mt-1 max-w-2xl text-sm leading-6 text-white/70">
                        {message.text}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
            <form
              onSubmit={send}
              className="flex gap-3 border-t border-white/10 p-4"
            >
              <Input
                value={draft}
                onChange={event => setDraft(event.target.value)}
                placeholder="Compartilhe uma dúvida ou uma descoberta..."
                className="admin-input"
              />
              <Button
                type="submit"
                className="btn-magic shrink-0"
                aria-label="Enviar mensagem"
              >
                <Send size={16} />
              </Button>
            </form>
          </section>
          <aside className="space-y-6">
            <section className="surface-card p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-semibold text-white">
                  <Users size={17} className="text-[var(--cyan)]" />{" "}
                  participantes
                </h2>
                <span className="text-xs text-white/35">
                  {allParticipants.length}
                </span>
              </div>
              <div className="mt-5 space-y-4">
                {allParticipants.map(participant => (
                  <div key={participant.id} className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={participant.avatarUrl || undefined} />
                      <AvatarFallback className="bg-[var(--violet)] text-xs text-white">
                        {initials(participant.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {participant.name}
                      </p>
                      <p className="truncate text-[11px] text-white/40">
                        {participant.status}
                      </p>
                    </div>
                    <span className="ml-auto h-2 w-2 rounded-full bg-[var(--signal)]" />
                  </div>
                ))}
              </div>
            </section>
            <section className="surface-card p-5">
              <p className="eyebrow">próximo marco</p>
              <h2 className="display mt-2 text-2xl text-white">
                Criar seu primeiro endpoint
              </h2>
              <p className="mt-3 text-xs leading-5 text-white/50">
                Quando terminar, compartilhe o contrato aqui e receba feedback
                da turma.
              </p>
              <div className="mt-5 flex items-center gap-2 text-xs text-[var(--signal)]">
                <CheckCircle2 size={15} /> 72% concluído
              </div>
            </section>
            <section className="surface-card bg-[var(--violet)]/10 p-5">
              <MessageCircle size={18} className="text-[var(--violet-light)]" />
              <p className="mt-3 text-xs leading-5 text-white/60">
                <strong className="text-white">Dica:</strong> mantenha o mouse
                sobre o nome de alguém por 3 segundos para conhecer o perfil.
              </p>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
