import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  Box,
  Check,
  ChevronRight,
  Code2,
  Database,
  Flame,
  Layers3,
  Menu,
  MessageCircle,
  Network,
  Play,
  Rocket,
  Search,
  Server,
  Sparkles,
  Terminal,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import portal from "@/data/portal.json";
import { tracks } from "@/data/labCatalog";
import LabsAgent from "@/components/LabsAgent";

type CategoryKey =
  | "all"
  | "java"
  | "spring"
  | "postgres"
  | "react"
  | "vite"
  | "architecture";

type Category = {
  key: Exclude<CategoryKey, "all">;
  label: string;
  eyebrow: string;
  description: string;
  lessons: string;
  icon: LucideIcon;
  tone: string;
};

const categories: Category[] = [
  {
    key: "java",
    label: "Java",
    eyebrow: "base sólida",
    description:
      "Orientação a objetos, coleções e boas decisões para escrever código que cresce.",
    lessons: "12 aulas",
    icon: Code2,
    tone: "violet",
  },
  {
    key: "spring",
    label: "Spring Boot",
    eyebrow: "backend",
    description:
      "APIs REST, segurança, injeção de dependências e arquitetura em camadas.",
    lessons: "18 aulas",
    icon: Server,
    tone: "lime",
  },
  {
    key: "postgres",
    label: "PostgreSQL",
    eyebrow: "dados",
    description:
      "Modelagem, SQL avançado e persistência confiável para produtos reais.",
    lessons: "10 aulas",
    icon: Database,
    tone: "blue",
  },
  {
    key: "react",
    label: "React",
    eyebrow: "interface",
    description:
      "Componentes, estado e experiências que transformam dados em produto.",
    lessons: "14 aulas",
    icon: Layers3,
    tone: "cyan",
  },
  {
    key: "vite",
    label: "Vite",
    eyebrow: "tooling",
    description:
      "Um fluxo frontend rápido, previsível e pronto para iterar com o time.",
    lessons: "08 aulas",
    icon: Zap,
    tone: "amber",
  },
  {
    key: "architecture",
    label: "Arquitetura",
    eyebrow: "visão de produto",
    description:
      "Conecte tudo: contratos, camadas, deploy e decisões que evitam retrabalho.",
    lessons: "09 aulas",
    icon: Network,
    tone: "pink",
  },
];

const routeItems = [
  {
    number: "01",
    title: "Fundamentos Java",
    meta: "12 aulas · 72%",
    progress: 72,
    status: "done",
  },
  {
    number: "02",
    title: "Spring Boot na prática",
    meta: "18 aulas · próximo",
    progress: 48,
    status: "active",
  },
  {
    number: "03",
    title: "PostgreSQL e persistência",
    meta: "10 aulas · bloqueado",
    progress: 12,
    status: "locked",
  },
  {
    number: "04",
    title: "React + Vite",
    meta: "14 aulas · bloqueado",
    progress: 0,
    status: "locked",
  },
];

const categoryContent: Record<Exclude<CategoryKey, "all">, string[]> = {
  java: ["Classes e objetos", "Coleções e generics", "Streams e lambdas"],
  spring: [
    "Primeiro endpoint REST",
    "Injeção de dependências",
    "Security + JWT",
  ],
  postgres: ["Modelagem relacional", "Joins sem medo", "Índices e performance"],
  react: [
    "Componentes que escalam",
    "Estado e composição",
    "Dados em tempo real",
  ],
  vite: ["Setup de projeto", "Ambiente e variáveis", "Build para produção"],
  architecture: [
    "Contrato entre camadas",
    "Observabilidade",
    "Deploy com confiança",
  ],
};

function SectionHeading({
  kicker,
  title,
  detail,
  id,
}: {
  kicker: string;
  title: React.ReactNode;
  detail: string;
  id?: string;
}) {
  return (
    <div id={id} className="section-heading">
      <div>
        <p className="eyebrow">
          <span className="eyebrow-dot" /> {kicker}
        </p>
        <h2 className="display section-title">{title}</h2>
      </div>
      <p className="section-detail">{detail}</p>
    </div>
  );
}

function TiltCard({
  children,
  className = "",
  tone = "violet",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: string;
}) {
  return (
    <div
      className={`surface-card tilt-card ${tone} ${className}`}
      onMouseMove={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty(
          "--mx",
          `${((event.clientX - rect.left) / rect.width) * 100}%`
        );
        event.currentTarget.style.setProperty(
          "--my",
          `${((event.clientY - rect.top) / rect.height) * 100}%`
        );
      }}
    >
      {children}
    </div>
  );
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState<CategoryKey>("all");
  const [goal, setGoal] = useState("backend");
  const [query, setQuery] = useState("");
  const [completed, setCompleted] = useState<string[]>(["Fundamentos Java"]);

  useEffect(() => {
    const handleOpenAgent = () =>
      window.dispatchEvent(new CustomEvent("labs-agent-open"));
    window.addEventListener("labs-agent-open", handleOpenAgent);
    return () => window.removeEventListener("labs-agent-open", handleOpenAgent);
  }, []);

  const visibleCategories = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return categories.filter(item => {
      const matchesCategory = category === "all" || item.key === category;
      const matchesQuery =
        !normalized ||
        `${item.label} ${item.description} ${item.eyebrow}`
          .toLowerCase()
          .includes(normalized);
      return matchesCategory && matchesQuery;
    });
  }, [category, query]);

  const nextLesson = tracks[0].items[6];
  const completedCount = completed.length;

  function toggleLesson(title: string) {
    setCompleted(current =>
      current.includes(title)
        ? current.filter(item => item !== title)
        : [...current, title]
    );
  }

  function openAgent() {
    window.dispatchEvent(new CustomEvent("labs-agent-open"));
  }

  return (
    <div className="devpath-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="grid-noise" />

      <header className="site-header">
        <div className="header-inner">
          <a href="#top" className="brand" aria-label="DevPath início">
            <span className="brand-mark">
              <span />
            </span>
            <span className="brand-copy">
              <strong>DEVPATH</strong>
              <small>full stack java</small>
            </span>
          </a>
          <nav className="main-nav" aria-label="Navegação principal">
            <a className="active" href="#trilha">
              Roteiro
            </a>
            <a href="#categorias">Categorias</a>
            <a href="#projetos">Projetos</a>
            <a href="#laboratorios">Laboratórios</a>
            <a href="/sala-de-aula">Sala de aula</a>
            <a href="/meus-dados">Meus dados</a>
            <a className="sr-only" href="#html-games">
              HTML Games
            </a>
            <span className="sr-only text-[14px] uppercase">
              navegação de estudos
            </span>
          </nav>
          <div className="header-actions">
            <span className="online-status">
              <i /> online
            </span>
            <a href="#trilha" className="header-cta">
              Continuar <ArrowRight size={15} />
            </a>
            <button
              className="menu-trigger"
              onClick={() => setMenuOpen(value => !value)}
              aria-label="Abrir menu"
            >
              {menuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="mobile-nav">
            <a href="#trilha" onClick={() => setMenuOpen(false)}>
              Roteiro
            </a>
            <a href="#categorias" onClick={() => setMenuOpen(false)}>
              Categorias
            </a>
            <a href="#projetos" onClick={() => setMenuOpen(false)}>
              Projetos
            </a>
            <a href="#laboratorios" onClick={() => setMenuOpen(false)}>
              Laboratórios
            </a>
            <a href="/sala-de-aula" onClick={() => setMenuOpen(false)}>
              Sala de aula
            </a>
            <a href="/meus-dados" onClick={() => setMenuOpen(false)}>
              Meus dados
            </a>
            <a
              className="sr-only"
              href="#trilhas"
              onClick={() => setMenuOpen(false)}
            >
              Todas as trilhas
            </a>
            <a
              className="sr-only"
              href="#html-games"
              onClick={() => setMenuOpen(false)}
            >
              HTML Games
            </a>
            <button onClick={openAgent}>
              <Bot size={16} /> Falar com o agente
            </button>
          </nav>
        )}
      </header>

      <div className="announcement">
        <span>
          <Sparkles size={14} /> nova jornada publicada
        </span>
        <b>Spring Boot + React: do contrato ao deploy</b>
        <a href="#trilha">
          ver roteiro <ArrowRight size={13} />
        </a>
      </div>

      <main id="top" className="page-wrap">
        <section className="hero-section">
          <div className="hero-copy reveal-up">
            <div className="hero-kicker">
              <span className="pulse-dot" /> trilha guiada · turma 2026.1
            </div>
            <h1 className="display hero-title">
              Seu próximo
              <br />
              <em>nível</em> começa aqui.
            </h1>
            <p className="hero-lede">
              Aprenda a construir produtos completos com Java, Spring Boot,
              PostgreSQL, React e Vite — com a clareza de quem já percorreu o
              caminho.
            </p>
            <div className="hero-actions">
              <a href="#trilha" className="primary-cta">
                Começar meu roteiro <ArrowRight size={17} />
              </a>
              <button className="text-cta" onClick={openAgent}>
                <span className="play-icon">
                  <Play size={12} fill="currentColor" />
                </span>{" "}
                conhecer o agente
              </button>
            </div>
            <div className="hero-proof">
              <div className="avatar-stack">
                <span>AP</span>
                <span>JV</span>
                <span>+</span>
              </div>
              <p>
                <strong>+2.400 devs</strong> já estão construindo
                <br />
                com uma trilha mais clara.
              </p>
            </div>
          </div>

          <div className="hero-agent surface-card reveal-up delay-1">
            <div className="agent-glow" />
            <div className="agent-card-top">
              <span className="agent-badge">
                <Bot size={15} /> devpath agent
              </span>
              <span className="agent-live">
                <i /> ativo agora
              </span>
            </div>
            <div className="agent-orbit">
              <div className="orbit-ring ring-a" />
              <div className="orbit-ring ring-b" />
              <div className="agent-avatar">
                <Bot size={32} />
              </div>
              <span className="orbit-node node-a">
                <Code2 size={13} />
              </span>
              <span className="orbit-node node-b">
                <Database size={13} />
              </span>
              <span className="orbit-node node-c">
                <Layers3 size={13} />
              </span>
            </div>
            <p className="agent-greeting">
              Olá, Anderson. <span>Que bom ter você por aqui.</span>
            </p>
            <p className="agent-recommendation">
              Pelo seu momento, eu recomendo começar por{" "}
              <strong>Spring Boot na prática</strong>. Você já domina a base —
              agora é hora de transformar conceito em API.
            </p>
            <div className="agent-next">
              <span className="next-label">
                <Zap size={13} /> recomendação do dia
              </span>
              <div>
                <strong>07</strong>
                <span>O primeiro endpoint REST</span>
                <small>12 min · nível iniciante</small>
              </div>
              <ChevronRight size={18} />
            </div>
            <button className="agent-open-button" onClick={openAgent}>
              Conversar com o agente <MessageCircle size={15} />
            </button>
          </div>
        </section>

        <section className="metrics-row" aria-label="Números da plataforma">
          <div>
            <strong>05</strong>
            <span>
              tecnologias
              <br />
              na trilha
            </span>
          </div>
          <div>
            <strong>71</strong>
            <span>
              aulas práticas
              <br />
              disponíveis
            </span>
          </div>
          <div>
            <strong>04</strong>
            <span>
              projetos para
              <br />
              portfólio
            </span>
          </div>
          <div>
            <strong>100%</strong>
            <span>
              aprendizado
              <br />
              mão na massa
            </span>
          </div>
          <div className="metrics-note">
            <Flame size={18} />
            <span>
              <strong>ritmo ativo</strong>
              <br />3 dias seguidos estudando
            </span>
          </div>
        </section>

        <section id="categorias" className="section-block categories-section">
          <SectionHeading
            kicker="01 / mapa de habilidades"
            title={
              <>
                Tudo o que você precisa.
                <br />
                <span>Na ordem certa.</span>
              </>
            }
            detail="Cada categoria existe para resolver uma parte da jornada. Explore, escolha um foco e avance com contexto — sem pular fundamentos."
          />
          <div className="category-toolbar">
            <div className="category-tabs">
              <button
                className={category === "all" ? "selected" : ""}
                onClick={() => setCategory("all")}
              >
                Todas <span>06</span>
              </button>
              {categories.map(item => (
                <button
                  key={item.key}
                  className={category === item.key ? "selected" : ""}
                  onClick={() => setCategory(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <label className="search-box">
              <Search size={15} />
              <input
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Buscar assunto"
                aria-label="Buscar assunto"
              />
            </label>
          </div>
          <div className="category-grid">
            {visibleCategories.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  className="category-card surface-card"
                  onClick={() => setCategory(item.key)}
                >
                  <div className="category-icon">
                    <Icon size={20} />
                  </div>
                  <div className="category-card-head">
                    <span>{item.eyebrow}</span>
                    <small>{item.lessons}</small>
                  </div>
                  <h3 className="display">{item.label}</h3>
                  <p>{item.description}</p>
                  <div className="category-foot">
                    <span>ver assuntos</span>
                    <ArrowRight size={15} />
                  </div>
                  <div className="category-line" />
                </button>
              );
            })}
          </div>
          {category !== "all" && (
            <div className="topic-strip">
              <span className="topic-label">assuntos em foco</span>
              {categoryContent[category].map(item => (
                <span key={item} className="topic-pill">
                  <Check size={12} /> {item}
                </span>
              ))}
            </div>
          )}
        </section>

        <section id="trilha" className="section-block route-section">
          <span id="trilhas" className="anchor-alias" />
          <SectionHeading
            kicker="02 / seu roteiro"
            title={
              <>
                Uma rota clara para
                <br />
                <span>construir de verdade.</span>
              </>
            }
            detail="Você não precisa aprender tudo hoje. Precisa saber qual é o próximo passo — e ter um projeto esperando por você no fim."
          />
          <div className="route-layout">
            <div className="route-card surface-card">
              <div className="route-card-head">
                <div>
                  <span className="label-chip">
                    <Rocket size={13} /> trilha recomendada
                  </span>
                  <h3 className="display">
                    Java Full Stack
                    <br />
                    <span>do zero ao produto</span>
                  </h3>
                </div>
                <div className="route-score">
                  <strong>32%</strong>
                  <span>concluído</span>
                </div>
              </div>
              <div className="route-progress">
                <span style={{ width: "32%" }} />
              </div>
              <div className="route-goal-label">Qual é seu foco agora?</div>
              <div className="goal-switcher">
                {[
                  ["backend", "Backend"],
                  ["frontend", "Frontend"],
                  ["fullstack", "Full stack"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    className={goal === id ? "selected" : ""}
                    onClick={() => setGoal(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="goal-hint">
                Rota ajustada para quem quer dominar{" "}
                <strong>
                  {goal === "backend"
                    ? "APIs e arquitetura"
                    : goal === "frontend"
                      ? "interfaces e experiência"
                      : "o produto de ponta a ponta"}
                  .
                </strong>
              </p>
              <a className="route-cta" href="#proximo">
                Continuar a trilha <ArrowRight size={16} />
              </a>
            </div>
            <div className="route-steps">
              {routeItems.map((item, index) => (
                <div className={`route-step ${item.status}`} key={item.number}>
                  <div className="step-rail">
                    <span>
                      {item.status === "done" ? (
                        <Check size={14} />
                      ) : (
                        item.number
                      )}
                    </span>
                    {index < routeItems.length - 1 && <i />}
                  </div>
                  <div className="step-content">
                    <div className="step-top">
                      <div>
                        <span className="step-kicker">
                          módulo {item.number}
                        </span>
                        <h3 className="display">{item.title}</h3>
                      </div>
                      <span className="step-meta">{item.meta}</span>
                    </div>
                    <div className="progress-track">
                      <span style={{ width: `${item.progress}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="proximo" className="next-lesson surface-card">
          <div className="next-lesson-art">
            <div className="code-window">
              <div className="window-bar">
                <i />
                <i />
                <i />
                <span>OrderController.java</span>
              </div>
              <pre>
                <span className="code-purple">@GetMapping</span>(
                <span className="code-green">"/orders"</span>)<br />
                <span className="code-purple">
                  public
                </span> List&lt;Order&gt;{" "}
                <span className="code-blue">findAll</span>() {"{"}
                <br /> <span className="code-purple">return</span> orderService.
                <span className="code-blue">findAll</span>();
                <br />
                {"}"}
              </pre>
            </div>
            <span className="floating-tag tag-java">
              <Code2 size={12} /> Java
            </span>
            <span className="floating-tag tag-api">
              <Network size={12} /> REST API
            </span>
          </div>
          <div className="next-lesson-copy">
            <span className="eyebrow">próximo passo recomendado</span>
            <h2 className="display">
              O primeiro
              <br />
              <span>endpoint REST</span>
            </h2>
            <p>{nextLesson.summary}</p>
            <div className="lesson-meta">
              <span>
                <BookOpen size={14} /> aula 07 de 18
              </span>
              <span>
                <Zap size={14} /> 12 min
              </span>
            </div>
            <a href={nextLesson.href} className="primary-cta small">
              Abrir aula <ArrowRight size={16} />
            </a>
          </div>
        </section>

        <section id="projetos" className="section-block projects-section">
          <SectionHeading
            kicker="03 / laboratório de produto"
            title={
              <>
                Aprenda fazendo.
                <br />
                <span>Publique sabendo.</span>
              </>
            }
            detail="Teoria vira repertório quando encontra uma decisão de produto. Esses projetos conectam as peças da trilha."
          />
          <div className="project-grid">
            {portal.apps.map((app, index) => (
              <a
                href={app.href}
                className="project-card surface-card"
                key={app.title}
              >
                <div className={`project-visual visual-${index + 1}`}>
                  <span className="project-number">0{index + 1}</span>
                  {index === 0 ? (
                    <>
                      <div className="project-terminal">
                        <span>$</span> ./mvnw spring-boot:run
                        <br />
                        <b>Application started</b>
                      </div>
                      <span className="visual-chip chip-db">
                        <Database size={12} /> postgres
                      </span>
                      <span className="visual-chip chip-spring">
                        <Server size={12} /> spring
                      </span>
                    </>
                  ) : index === 1 ? (
                    <>
                      <div className="project-grid-art">
                        <span />
                        <span />
                        <span />
                        <span />
                        <span />
                        <span />
                        <span />
                        <span />
                        <span />
                      </div>
                      <span className="visual-chip chip-vite">
                        <Zap size={12} /> vite
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="project-rings">
                        <span />
                        <span />
                        <span />
                        <Bot size={22} />
                      </div>
                      <span className="visual-chip chip-ai">
                        <Sparkles size={12} /> agent ready
                      </span>
                    </>
                  )}
                </div>
                <div className="project-copy">
                  <div className="project-label">
                    <span>{app.tag}</span>
                    <ArrowUpRight size={15} />
                  </div>
                  <h3 className="display">{app.title}</h3>
                  <p>{app.summary}</p>
                  <span className="project-link">
                    explorar projeto <ArrowRight size={14} />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>

        <section id="laboratorios" className="section-block labs-section">
          <span id="html-games" className="anchor-alias" />
          <SectionHeading
            kicker="04 / prática sem medo"
            title={
              <>
                Um lugar para
                <br />
                <span>testar ideias.</span>
              </>
            }
            detail="Laboratórios visuais, exercícios e jogos para você aprender o conceito antes de se preocupar com a sintaxe."
          />
          <div className="labs-grid">
            <a className="lab-feature surface-card" href="/labs/sqllab.html">
              <div className="lab-feature-top">
                <span className="label-chip">
                  <Database size={13} /> visual lab
                </span>
                <span>SQL</span>
              </div>
              <div className="lab-query">
                <span className="code-purple">SELECT</span> customers.name,
                <br />
                <span className="code-purple">COUNT</span>(orders.id)
                <br />
                <span className="code-purple">FROM</span> orders{" "}
                <span className="code-purple">JOIN</span> customers
              </div>
              <div className="lab-feature-bottom">
                <div>
                  <h3 className="display">SQL sem caixa-preta</h3>
                  <p>
                    Veja joins, filtros e relações acontecendo em tempo real.
                  </p>
                </div>
                <ArrowUpRight size={20} />
              </div>
            </a>
            <div className="lab-list">
              {[
                {
                  title: "Arquitetura Spring Boot",
                  meta: "12 aulas visuais",
                  icon: Server,
                  href: "/labs/trilhasb/01arquitetura.html",
                },
                {
                  title: "Docker para devs",
                  meta: "laboratório interativo",
                  icon: Box,
                  href: "/labs/VisualLabs/VisualDocker.html",
                },
                {
                  title: "Jogue para aprender lógica",
                  meta: "5 desafios HTML",
                  icon: Trophy,
                  href: "/labs/Games/GameCyberDragon.html",
                },
              ].map(lab => {
                const Icon = lab.icon;
                return (
                  <a
                    href={lab.href}
                    className="lab-row surface-card"
                    key={lab.title}
                  >
                    <span className="lab-row-icon">
                      <Icon size={18} />
                    </span>
                    <span>
                      <strong>{lab.title}</strong>
                      <small>{lab.meta}</small>
                    </span>
                    <ChevronRight size={17} />
                  </a>
                );
              })}
            </div>
            <div className="legacy-learning-links">
              <span>Learning Labs disponíveis</span>
              {portal.learningLabs.map(lab => (
                <a href={lab.href} key={lab.title}>
                  {lab.title} <ArrowUpRight size={12} />
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="final-cta surface-card">
          <div className="final-mark">
            <Terminal size={24} />
          </div>
          <div>
            <span className="eyebrow">o próximo commit é seu</span>
            <h2 className="display">
              Pare de colecionar abas.
              <br />
              <span>Comece a construir.</span>
            </h2>
            <p>
              O agente já separou o primeiro passo. Você só precisa dar play.
            </p>
          </div>
          <button className="primary-cta" onClick={openAgent}>
            Montar minha jornada <Bot size={16} />
          </button>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-brand">
          <span className="brand-mark small">
            <span />
          </span>
          <span>
            <strong>DEVPATH</strong>
            <small>full stack java</small>
          </span>
        </div>
        <p>feito para quem aprende construindo.</p>
        <div className="footer-links">
          <a href="#top">voltar ao topo ↑</a>
          <a href="mailto:contato@devpath.local">falar com a turma</a>
        </div>
      </footer>
      <LabsAgent />
    </div>
  );
}
