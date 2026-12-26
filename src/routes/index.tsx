import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  CircleHelp,
  Code2,
  Filter,
  Flame,
  GitBranch,
  GraduationCap,
  Layers3,
  Lock,
  Menu,
  Play,
  Rocket,
  Share2,
  Send,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  Trophy,
  X,
  Zap,
} from "lucide-react";

export const Route = createFileRoute("/")({ component: Index });

type Theme = "atual" | "escuro" | "cyber" | "holo";
type Workspace = "arena" | "playground" | "mentor" | "roadmap" | "analytics" | "portfolio";

type Challenge = {
  title: string;
  track: string;
  level: string;
  xp: number;
  duration: string;
  done?: boolean;
};

const challenges: Challenge[] = [
  {
    title: "Modelando uma API de tarefas",
    track: "Spring Boot",
    level: "Intermediário",
    xp: 240,
    duration: "45 min",
  },
  {
    title: "Streams: filtrando pedidos",
    track: "Java",
    level: "Fundamentos",
    xp: 120,
    duration: "25 min",
    done: true,
  },
  {
    title: "Validação e DTOs",
    track: "Spring Boot",
    level: "Intermediário",
    xp: 180,
    duration: "35 min",
  },
  {
    title: "Concorrência sem condições de corrida",
    track: "Java",
    level: "Avançado",
    xp: 320,
    duration: "55 min",
  },
];

const roadmap = [
  ["Java Fundamentals", "Fundamentos, sintaxe e coleções", "done"],
  ["Object Oriented Programming", "Abstração, herança e SOLID", "active"],
  ["Advanced Java", "Streams, concorrência e JVM", "active"],
  ["Spring Framework", "IoC, DI e Application Context", "locked"],
  ["Spring Boot", "Auto Configuration e produção", "locked"],
  ["REST APIs", "Controllers, DTOs e validação", "locked"],
  ["Spring Data JPA", "Persistência e relacionamentos", "locked"],
  ["Security & Testing", "JWT, JUnit e Mockito", "locked"],
  ["Cloud & DevOps", "Docker, observabilidade e microsserviços", "locked"],
] as const;

const starterCode = `@RestController
@RequestMapping("/tasks")
public class TaskController {

    @GetMapping
    public List<Task> list() {
        return service.findAll();
    }
}`;

function Index() {
  const [theme, setTheme] = useState<Theme>(
    () => {
      if (typeof window === "undefined") return "escuro";
      const salvo = localStorage.getItem("ti-theme");
      // Migração: 'dark' antigo -> 'escuro' (preto, verde/laranja).
      if (salvo === "dark") return "escuro";
      return (salvo as Theme) || "escuro";
    },
  );
  const [workspace, setWorkspace] = useState<Workspace>("arena");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [code, setCode] = useState(() =>
    typeof window !== "undefined" ? localStorage.getItem("ti-code") || starterCode : starterCode,
  );
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [mentorQuestion, setMentorQuestion] = useState("");
  const [mentorSent, setMentorSent] = useState(false);
  const [completed, setCompleted] = useState<string[]>(() => {
    if (typeof window === "undefined") return ["Streams: filtrando pedidos"];
    try {
      const saved = JSON.parse(localStorage.getItem("ti-completed") || "null");
      return Array.isArray(saved)
        ? saved.filter((item): item is string => typeof item === "string")
        : ["Streams: filtrando pedidos"];
    } catch {
      return ["Streams: filtrando pedidos"];
    }
  });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("ti-theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("ti-code", code);
  }, [code]);

  useEffect(() => {
    localStorage.setItem("ti-completed", JSON.stringify(completed));
  }, [completed]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3400);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const progress = useMemo(
    () => Math.round((completed.length / challenges.length) * 100),
    [completed],
  );
  const navItems: { id: Workspace; label: string; icon: typeof Target }[] = [
    { id: "arena", label: "Challenge Arena", icon: Target },
    { id: "playground", label: "Code Playground", icon: Code2 },
    { id: "mentor", label: "AI Coding Mentor", icon: Bot },
    { id: "roadmap", label: "Developer Roadmap", icon: GitBranch },
    { id: "analytics", label: "Performance Analytics", icon: BarChart3 },
    { id: "portfolio", label: "Developer Portfolio", icon: GraduationCap },
  ];

  const toggleChallenge = (title: string) => {
    setCompleted((current) =>
      current.includes(title) ? current.filter((item) => item !== title) : [...current, title],
    );
    setNotice(
      completed.includes(title)
        ? "Desafio reaberto para você praticar novamente."
        : "Desafio concluído. Seu progresso foi salvo neste dispositivo.",
    );
  };

  const shareProgress = async () => {
    const shareText = `Estou evoluindo em Java e Spring Boot no TI Classroom: ${progress}% da minha trilha concluída.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Minha evolução no TI Classroom", text: shareText });
        setNotice("Cartão de evolução compartilhado.");
      } else {
        await navigator.clipboard.writeText(shareText);
        setNotice("Mensagem de evolução copiada para compartilhar onde quiser.");
      }
    } catch {
      setNotice("Compartilhamento cancelado.");
    }
  };

  const analyzeLocally = () => {
    const findings: string[] = [];
    if (!code.includes("@RequestMapping"))
      findings.push("Adicione um mapeamento de rota explícito ao controller.");
    if (code.includes("new "))
      findings.push("Prefira injeção de dependências em vez de instanciar serviços manualmente.");
    if (!code.includes("ResponseEntity") && code.includes("@GetMapping"))
      findings.push("Considere declarar o contrato HTTP com ResponseEntity e status explícitos.");
    setAnalysis(
      findings.length
        ? findings.join(" ")
        : "Nenhum alerta estrutural encontrado pela análise local. Isso não compila nem executa o código; para uma revisão com IA, envie o snippet ao backend autenticado.",
    );
  };

  return (
    <div className="product-shell" data-theme={theme}>
      <aside className={`product-sidebar ${mobileOpen ? "is-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Code2 size={19} />
          </div>
          <div>
            <strong>
              TI<span>CLASSROOM</span>
            </strong>
            <small>LEARNING OS · 2.0</small>
          </div>
          <button
            className="mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Fechar menu"
          >
            <X size={18} />
          </button>
        </div>
        <div className="sidebar-label">Workspace</div>
        <nav>
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`side-nav ${workspace === id ? "active" : ""}`}
              onClick={() => {
                setWorkspace(id);
                setMobileOpen(false);
              }}
            >
              <Icon size={17} />
              <span>{label}</span>
              {id === "mentor" && <i>IA</i>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="level-mini">
            <div className="avatar">AS</div>
            <div>
              <strong>Alex Silva</strong>
              <small>Junior Developer</small>
            </div>
            <ChevronRight size={15} />
          </div>
          <div className="theme-switcher">
            <span>Tema</span>
            <button
              className={theme === "atual" ? "selected" : ""}
              onClick={() => setTheme("atual")}
              title="Claro verde e laranja"
            >
              A
            </button>
            <button
              className={theme === "escuro" ? "selected" : ""}
              onClick={() => setTheme("escuro")}
              title="Modo escuro: fundo preto, verde e laranja"
            >
              E
            </button>
            <button
              className={theme === "cyber" ? "selected" : ""}
              onClick={() => setTheme("cyber")}
            >
              C
            </button>
            <button className={theme === "holo" ? "selected" : ""} onClick={() => setTheme("holo")}>
              H
            </button>
          </div>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className="sidebar-overlay"
          onClick={() => setMobileOpen(false)}
          aria-label="Fechar menu"
        />
      )}

      <main className="product-main">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu"
          >
            <Menu size={21} />
          </button>
          <div className="crumb">
            <span>TI Classroom</span>
            <ChevronRight size={14} />
            <strong>{navItems.find((item) => item.id === workspace)?.label}</strong>
          </div>
          <div className="top-actions">
            <span className="streak">
              <Flame size={16} /> 7 dias
            </span>
            <span className="xp-pill">
              <Zap size={15} /> 1.840 XP
            </span>
            <div className="top-avatar">AS</div>
          </div>
        </header>
        <div className="content">
          {workspace === "arena" && (
            <Arena
              progress={progress}
              completed={completed}
              toggleChallenge={toggleChallenge}
              setWorkspace={setWorkspace}
              shareProgress={shareProgress}
            />
          )}
          {workspace === "playground" && (
            <Playground
              code={code}
              setCode={setCode}
              analysis={analysis}
              analyze={analyzeLocally}
              setWorkspace={setWorkspace}
            />
          )}
          {workspace === "mentor" && (
            <Mentor
              question={mentorQuestion}
              setQuestion={setMentorQuestion}
              sent={mentorSent}
              setSent={setMentorSent}
            />
          )}
          {workspace === "roadmap" && <Roadmap progress={progress} />}
          {workspace === "analytics" && <Analytics progress={progress} />}
          {workspace === "portfolio" && (
            <Portfolio progress={progress} shareProgress={shareProgress} />
          )}
        </div>
        {notice && (
          <div className="toast-notice" role="status">
            <Check size={15} /> {notice}
          </div>
        )}
      </main>
    </div>
  );
}

function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="page-intro">
      <div>
        <div className="eyebrow">
          <Sparkles size={13} /> {eyebrow}
        </div>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
      <span className="icon-button" aria-label="Informação da seção" role="img">
        <CircleHelp size={19} />
      </span>
    </div>
  );
}

function Arena({
  progress,
  completed,
  toggleChallenge,
  setWorkspace,
  shareProgress,
}: {
  progress: number;
  completed: string[];
  toggleChallenge: (title: string) => void;
  setWorkspace: (workspace: Workspace) => void;
  shareProgress: () => void;
}) {
  const [trackFilter, setTrackFilter] = useState("Todos");
  const filteredChallenges = challenges.filter(
    (challenge) => trackFilter === "Todos" || challenge.track === trackFilter,
  );

  return (
    <>
      <PageIntro eyebrow="SPRING BOOT CHALLENGE ARENA" title="Evolua criando software real.">
        <>
          Desafios progressivos para dominar Java e Spring Boot, com feedback claro em cada etapa.
        </>
      </PageIntro>
      <div className="hero-grid">
        <section className="hero-card">
          <div className="hero-orb">
            <Rocket size={28} />
          </div>
          <div>
            <span className="card-kicker">PRÓXIMO DESBLOQUEIO</span>
            <h2>Spring Framework</h2>
            <p>Complete mais 3 desafios de OOP para liberar IoC e Dependency Injection.</p>
            <div className="progress-line">
              <span style={{ width: `${progress}%` }} />
            </div>
            <small>
              {progress}% da etapa atual · {completed.length} de {challenges.length} desafios
              concluídos
            </small>
          </div>
          <button className="primary-button" onClick={() => setWorkspace("roadmap")}>
            Ver roadmap <ChevronRight size={16} />
          </button>
          <button className="share-progress-button" onClick={shareProgress}>
            <Share2 size={14} /> Compartilhar evolução
          </button>
        </section>
        <section className="rank-card">
          <div className="card-heading">
            <span>
              <Trophy size={17} /> RANKING SEMANAL
            </span>
            <span className="live-dot">VISUAL DEMO</span>
          </div>
          <div className="rank-number">
            #08 <small>de 124 devs</small>
          </div>
          <div className="rank-row">
            <div className="rank-avatar">ML</div>
            <span>Marina Lima</span>
            <b>2.460 XP</b>
          </div>
          <div className="rank-row current">
            <div className="rank-avatar">AS</div>
            <span>Você</span>
            <b>1.840 XP</b>
          </div>
          <div className="rank-row">
            <div className="rank-avatar">RC</div>
            <span>Rafael Costa</span>
            <b>1.720 XP</b>
          </div>
        </section>
      </div>
      <section className="section-block">
        <div className="section-title">
          <div>
            <span className="card-kicker">APRENDIZADO PRÁTICO</span>
            <h2>Desafios em destaque</h2>
          </div>
          <div className="challenge-filters">
            <Filter size={14} />
            {["Todos", "Java", "Spring Boot"].map((filter) => (
              <button
                key={filter}
                className={trackFilter === filter ? "selected" : ""}
                onClick={() => setTrackFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
        <div className="challenge-grid">
          {filteredChallenges.map((challenge) => (
            <article
              className={`challenge-card ${challenge.done ? "is-done" : ""}`}
              key={challenge.title}
            >
              <div className="challenge-top">
                <span className="track-tag">{challenge.track}</span>
                <span
                  className={`status-dot ${challenge.done || completed.includes(challenge.title) ? "done" : ""}`}
                >
                  {challenge.done || completed.includes(challenge.title) ? (
                    <Check size={12} />
                  ) : (
                    <Target size={12} />
                  )}
                </span>
              </div>
              <h3>{challenge.title}</h3>
              <div className="challenge-meta">
                <span>{challenge.level}</span>
                <span>{challenge.duration}</span>
                <b>+{challenge.xp} XP</b>
              </div>
              <button
                className={
                  challenge.done || completed.includes(challenge.title)
                    ? "done-button"
                    : "outline-button"
                }
                onClick={() => toggleChallenge(challenge.title)}
              >
                {challenge.done || completed.includes(challenge.title) ? (
                  <>
                    <Check size={14} /> Concluído
                  </>
                ) : (
                  <>
                    <Play size={14} /> Começar desafio
                  </>
                )}
              </button>
            </article>
          ))}
        </div>
      </section>
      <section className="daily-challenge-banner">
        <div className="daily-icon">
          <Zap size={18} />
        </div>
        <div>
          <span className="card-kicker">DESAFIO DO DIA · 240 XP</span>
          <h2>Crie um endpoint idempotente</h2>
          <p>Pratique PUT, validação e respostas HTTP previsíveis em uma API de tarefas.</p>
        </div>
        <button className="outline-button" onClick={() => setWorkspace("playground")}>
          Abrir laboratório <ChevronRight size={15} />
        </button>
      </section>
      <section className="lower-grid">
        <div className="panel mission-panel">
          <div className="section-title">
            <div>
              <span className="card-kicker">HOJE</span>
              <h2>Missões diárias</h2>
            </div>
            <Target size={19} />
          </div>
          <div className="mission">
            <span className="mission-check">
              <Check size={13} />
            </span>
            <div>
              <strong>Resolver um exercício Java</strong>
              <small>+80 XP · concluída</small>
            </div>
            <b>1/1</b>
          </div>
          <div className="mission">
            <span className="mission-check empty" />
            <div>
              <strong>Criar um endpoint REST</strong>
              <small>+120 XP · até 23:59</small>
            </div>
            <b>0/1</b>
          </div>
          <div className="mission">
            <span className="mission-check empty" />
            <div>
              <strong>Estudar por 25 minutos</strong>
              <small>+60 XP · até 23:59</small>
            </div>
            <b>0/1</b>
          </div>
        </div>
        <div className="panel battle-panel">
          <div className="section-title">
            <div>
              <span className="card-kicker">COMPETIÇÃO</span>
              <h2>Code Battle</h2>
            </div>
            <Swords size={19} />
          </div>
          <p>Uma sala rápida, critérios objetivos e resultado em tempo real.</p>
          <div className="battle-footer">
            <span>
              <span className="online-dot" /> salas disponíveis após conexão
            </span>
            <button className="primary-button" onClick={() => setWorkspace("playground")}>
              Entrar na arena <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

function Playground({
  code,
  setCode,
  analysis,
  analyze,
  setWorkspace,
}: {
  code: string;
  setCode: (value: string) => void;
  analysis: string | null;
  analyze: () => void;
  setWorkspace: (workspace: Workspace) => void;
}) {
  return (
    <>
      <PageIntro eyebrow="CODE PLAYGROUND · JAVA" title="Construa. Revise. Melhore.">
        <>
          Um espaço seguro para praticar Java e Spring Boot. A análise local não executa código
          arbitrário no navegador.
        </>
      </PageIntro>
      <div className="playground-layout">
        <section className="code-panel">
          <div className="editor-toolbar">
            <span>
              <Code2 size={15} /> TaskController.java
            </span>
            <span className="language-badge">JAVA</span>
          </div>
          <div className="editor-wrap">
            <div className="line-numbers">
              {code.split("\n").map((_, index) => (
                <span key={index}>{String(index + 1).padStart(2, "0")}</span>
              ))}
            </div>
            <textarea
              value={code}
              onChange={(event) => setCode(event.target.value)}
              spellCheck={false}
              aria-label="Editor de código Java"
            />
          </div>
          <div className="editor-actions">
            <button className="primary-button" onClick={analyze}>
              <Sparkles size={15} /> Analisar código
            </button>
            <button className="outline-button" onClick={() => setCode(starterCode)}>
              Restaurar exemplo
            </button>
            <span className="safe-note">
              <ShieldCheck size={14} /> sem execução no browser
            </span>
          </div>
        </section>
        <aside className="feedback-panel">
          <div className="feedback-head">
            <div>
              <span className="card-kicker">FEEDBACK</span>
              <h2>Code quality</h2>
            </div>
            <span className="score">
              {analysis ? "82" : "—"}
              <small>/100</small>
            </span>
          </div>
          {analysis ? (
            <div className="analysis-result">
              <div className="result-icon">
                <Check size={17} />
              </div>
              <p>{analysis}</p>
            </div>
          ) : (
            <div className="empty-feedback">
              <Bot size={25} />
              <p>Seu feedback aparecerá aqui.</p>
              <small>
                A análise local identifica padrões estruturais. A revisão com Groq/RAG exige backend
                autenticado e uma aula vinculada.
              </small>
            </div>
          )}
          <div className="feedback-row">
            <span>Estrutura</span>
            <b>Boa</b>
          </div>
          <div className="feedback-row">
            <span>Legibilidade</span>
            <b>Boa</b>
          </div>
          <div className="feedback-row">
            <span>Testes</span>
            <b className="muted">Não avaliado</b>
          </div>
          <button className="mentor-link" onClick={() => setWorkspace("mentor")}>
            <Bot size={15} /> Pedir orientação ao mentor <ChevronRight size={14} />
          </button>
        </aside>
      </div>
    </>
  );
}

function Mentor({
  question,
  setQuestion,
  sent,
  setSent,
}: {
  question: string;
  setQuestion: (value: string) => void;
  sent: boolean;
  setSent: (value: boolean) => void;
}) {
  const [mode, setMode] = useState<"professor" | "mentor" | "review">("professor");
  const modeCopy = {
    professor: "Explicação detalhada, contexto e exemplos antes da prática.",
    mentor: "Pistas progressivas para você raciocinar sem receber a solução de primeira.",
    review: "Estrutura de revisão para problemas, riscos e melhorias no seu código.",
  }[mode];

  return (
    <>
      <PageIntro eyebrow="AI CODING MENTOR" title="Aprenda com perguntas melhores.">
        <>
          Escolha o modo que combina com seu momento. O backend existente suporta Coder, Groq e
          revisão assíncrona via RAG.
        </>
      </PageIntro>
      <div className="mentor-grid">
        <section className="mentor-main">
          <div className="mode-tabs">
            <button
              className={mode === "professor" ? "selected" : ""}
              onClick={() => setMode("professor")}
            >
              <GraduationCap size={16} /> Professor
            </button>
            <button
              className={mode === "mentor" ? "selected" : ""}
              onClick={() => setMode("mentor")}
            >
              <Target size={16} /> Mentor
            </button>
            <button
              className={mode === "review" ? "selected" : ""}
              onClick={() => setMode("review")}
            >
              <ShieldCheck size={16} /> Code Review
            </button>
          </div>
          <div className="mode-description">
            <Sparkles size={14} /> {modeCopy}
          </div>
          <div className="chat-space">
            {sent ? (
              <>
                <div className="chat-bubble user">{question}</div>
                <div className="chat-bubble assistant">
                  <div className="assistant-icon">
                    <Bot size={15} />
                  </div>
                  <div>
                    <strong>Mentor pronto para ajudar</strong>
                    <p>
                      Sua pergunta foi preparada para envio ao serviço de IA. Para obter uma
                      resposta real, conecte esta tela a uma sessão autenticada e a uma aula
                      existente pelo contrato <code>POST /api/rag/chat</code>.
                    </p>
                    <small>O sistema não afirma ter executado ou compilado código.</small>
                  </div>
                </div>
              </>
            ) : (
              <div className="mentor-empty">
                <div className="mentor-orbit">
                  <Bot size={28} />
                </div>
                <h3>O que você está construindo?</h3>
                <p>Conte seu bloqueio. Eu guio o raciocínio sem entregar a solução de primeira.</p>
              </div>
            )}
          </div>
          <div className="prompt-box">
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ex.: por que meu @Transactional não está persistindo?"
            />
            <button
              className="send-button"
              disabled={!question.trim()}
              onClick={() => setSent(true)}
              aria-label="Enviar pergunta"
            >
              <Send size={17} />
            </button>
          </div>
          <div className="suggestions">
            <button onClick={() => setQuestion("Como aplicar SOLID neste service?")}>
              Como aplicar SOLID?
            </button>
            <button onClick={() => setQuestion("Explique este erro de injeção de dependência")}>
              Explicar um erro
            </button>
            <button onClick={() => setQuestion("Como testar este controller com Mockito?")}>
              Criar testes
            </button>
          </div>
        </section>
        <aside className="mentor-side">
          <div className="panel">
            <span className="card-kicker">SUA SESSÃO</span>
            <h2>O caminho do mentor</h2>
            <div className="mentor-step done">
              <Check size={14} />
              <span>Contexto compreendido</span>
            </div>
            <div className="mentor-step active">
              <span>2</span>
              <span>Escolha uma pergunta</span>
            </div>
            <div className="mentor-step">
              <span>3</span>
              <span>Receba uma pista</span>
            </div>
            <div className="mentor-step">
              <span>4</span>
              <span>Aplique e reflita</span>
            </div>
          </div>
          <div className="panel privacy-note">
            <ShieldCheck size={18} />
            <strong>Transparência por padrão</strong>
            <p>
              O mentor distingue sugestões locais de respostas geradas por IA e nunca simula uma
              compilação.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}

function Roadmap({ progress }: { progress: number }) {
  return (
    <>
      <PageIntro eyebrow="DEVELOPER ROADMAP" title="Seu próximo nível está visível.">
        <>
          Uma jornada guiada de Java até Cloud & DevOps, com desbloqueios baseados em conhecimento.
        </>
      </PageIntro>
      <div className="roadmap-summary">
        <div className="roadmap-ring">
          <strong>{progress}%</strong>
          <small>progresso</small>
        </div>
        <div>
          <span className="card-kicker">TRILHA PRINCIPAL</span>
          <h2>Java + Spring Boot</h2>
          <p>Você está construindo a base de OOP. Complete os desafios ativos para avançar.</p>
        </div>
        <div className="roadmap-stat">
          <b>1.840</b>
          <small>XP acumulado</small>
        </div>
        <div className="roadmap-stat">
          <b>7</b>
          <small>dias de sequência</small>
        </div>
      </div>
      <div className="roadmap-track">
        {roadmap.map(([title, desc, state], index) => (
          <div className={`roadmap-node ${state}`} key={title}>
            <div className="node-marker">
              {state === "done" ? (
                <Check size={15} />
              ) : state === "locked" ? (
                <Lock size={14} />
              ) : (
                index + 1
              )}
            </div>
            <div className="node-card">
              <div>
                <span className="node-index">ETAPA {String(index + 1).padStart(2, "0")}</span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
              <div className="node-meta">
                {state === "done" ? (
                  <span className="complete-label">
                    <Check size={13} /> concluído
                  </span>
                ) : state === "active" ? (
                  <span className="active-label">em progresso</span>
                ) : (
                  <span>bloqueado</span>
                )}
                <ChevronRight size={15} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Analytics({ progress }: { progress: number }) {
  return (
    <>
      <PageIntro eyebrow="AI PERFORMANCE ANALYTICS" title="Dados para estudar melhor.">
        <>
          Indicadores baseados nas atividades registradas nesta sessão.
          <span className="demo-badge">MODO DEMO · SEM BACKEND CONECTADO</span>
        </>
      </PageIntro>
      <div className="metric-grid">
        <div className="metric-card">
          <span>
            <ClockIcon />
          </span>
          <b>4h 32m</b>
          <small>tempo de estudo · esta semana</small>
          <em>+18% vs. semana anterior</em>
        </div>
        <div className="metric-card">
          <span>
            <Target size={18} />
          </span>
          <b>78%</b>
          <small>taxa de acerto</small>
          <em>+6% nos últimos 7 dias</em>
        </div>
        <div className="metric-card">
          <span>
            <Layers3 size={18} />
          </span>
          <b>{progress}%</b>
          <small>progresso na trilha</small>
          <em>2 etapas em andamento</em>
        </div>
        <div className="metric-card">
          <span>
            <Award size={18} />
          </span>
          <b>06</b>
          <small>conquistas desbloqueadas</small>
          <em>próxima a 160 XP</em>
        </div>
      </div>
      <div className="analytics-grid">
        <section className="panel chart-panel">
          <div className="section-title">
            <div>
              <span className="card-kicker">RITMO DE EVOLUÇÃO</span>
              <h2>XP por dia</h2>
            </div>
            <span className="chart-legend">
              <i /> XP ganho
            </span>
          </div>
          <div className="bar-chart">
            {[38, 55, 42, 76, 62, 88, 48].map((height, index) => (
              <div className="bar-column" key={index}>
                <div className="bar" style={{ height: `${height}%` }} />
                <small>{["S", "T", "Q", "Q", "S", "S", "D"][index]}</small>
              </div>
            ))}
          </div>
        </section>
        <section className="panel skills-panel">
          <div className="section-title">
            <div>
              <span className="card-kicker">MAPA DE COMPETÊNCIAS</span>
              <h2>Onde focar agora</h2>
            </div>
            <BarChart3 size={18} />
          </div>
          {[
            ["Java core", 82],
            ["OOP & SOLID", 64],
            ["Spring Boot", 31],
            ["Testes", 22],
          ].map(([label, value]) => (
            <div className="skill-row" key={label as string}>
              <div>
                <span>{label}</span>
                <b>{value}%</b>
              </div>
              <div className="skill-track">
                <i style={{ width: `${value}%` }} />
              </div>
            </div>
          ))}
          <div className="recommendation">
            <Sparkles size={15} />
            <span>
              <strong>Próxima recomendação</strong>
              <br />
              Pratique injeção de dependência antes de avançar.
            </span>
          </div>
        </section>
      </div>
    </>
  );
}

function ClockIcon() {
  return <span className="clock-icon">◷</span>;
}
function Portfolio({ progress, shareProgress }: { progress: number; shareProgress: () => void }) {
  return (
    <>
      <PageIntro eyebrow="DEVELOPER PORTFOLIO" title="Mostre sua evolução, não só o resultado.">
        <>
          Um perfil público opcional para compartilhar conquistas educacionais, projetos e
          tecnologias estudadas.
        </>
      </PageIntro>
      <div className="portfolio-header">
        <div className="portfolio-avatar">AS</div>
        <div>
          <span className="card-kicker">JUNIOR DEVELOPER</span>
          <h2>Alex Silva</h2>
          <p>Construindo APIs robustas com Java e Spring Boot.</p>
          <div className="tech-pills">
            <span>Java</span>
            <span>Spring Boot</span>
            <span>PostgreSQL</span>
            <span>Docker</span>
          </div>
        </div>
        <button className="outline-button" onClick={shareProgress}>
          Compartilhar perfil <Send size={14} />
        </button>
      </div>
      <div className="portfolio-grid">
        <section className="panel">
          <div className="section-title">
            <h2>Conquistas recentes</h2>
            <Award size={18} />
          </div>
          <div className="badge-grid">
            <div className="badge-item">
              <div className="badge-icon gold">♢</div>
              <strong>Primeiro desafio</strong>
              <small>Concluiu seu primeiro exercício</small>
            </div>
            <div className="badge-item">
              <div className="badge-icon cyan">7</div>
              <strong>Em sequência</strong>
              <small>7 dias estudando</small>
            </div>
            <div className="badge-item locked-badge">
              <div className="badge-icon">
                <Lock size={18} />
              </div>
              <strong>API Builder</strong>
              <small>Complete 3 projetos</small>
            </div>
          </div>
        </section>
        <section className="panel portfolio-progress">
          <span className="card-kicker">TRILHA ATUAL</span>
          <h2>Java + Spring Boot</h2>
          <div className="progress-line">
            <span style={{ width: `${progress}%` }} />
          </div>
          <div>
            <b>{progress}%</b>
            <small> · 2 de 9 etapas iniciadas</small>
          </div>
          <button className="mentor-link">
            Ver detalhes <ChevronRight size={14} />
          </button>
        </section>
      </div>
    </>
  );
}
