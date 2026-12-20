import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  Command,
  Cpu,
  Download,

  LockKeyhole,
  Menu,
  MoveUpRight,
  Radio,
  Search,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import portal from "@/data/portal.json";
import featuredImage from "@/assets/labs-featured.jpg";
import LabsAgent from "@/components/LabsAgent";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Labs - Professor Anderson" },
      {
        name: "description",
        content:
          "Portal editorial de tecnologia, front-end, dados e DevOps: artigos, apps e laboratórios visuais com agente de IA.",
      },
      { property: "og:title", content: "Labs Cyber Portal — Aprenda construindo" },
      {
        property: "og:description",
        content:
          "Artigos, apps e laboratórios visuais para transformar curiosidade em prática — com skins holográfica e cyberpunk.",
      },
    ],
  }),
  component: Index,
});

type Accent = "cyan" | "lime" | "magenta";
type Skin = "cyber" | "holo";

function TiltCard({
  children,
  className = "",
  accent = "var(--signal)",
}: {
  children: React.ReactNode;
  className?: string;
  accent?: string;
}) {
  return (
    <div
      className={`article-card glass glass-hover ${className}`}
      style={{ "--card-accent": accent } as React.CSSProperties}
      onMouseMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        event.currentTarget.style.setProperty("--gx", `${x}%`);
        event.currentTarget.style.setProperty("--gy", `${y}%`);
        event.currentTarget.style.transform = `perspective(900px) rotateX(${(50 - y) / 30}deg) rotateY(${(x - 50) / 30}deg) translateY(-4px)`;
      }}
      onMouseLeave={(event) => {
        event.currentTarget.style.transform = "";
      }}
    >
      {children}
    </div>
  );
}

function Meta({ children }: { children: React.ReactNode }) {
  return (
    <span className="mono text-[12px] uppercase tracking-[.16em] text-muted-foreground">
      {children}
    </span>
  );
}

function ArticleCard({
  article,
  index,
}: {
  article: (typeof portal.articles)[number];
  index: number;
}) {
  const accent = index % 2 ? "var(--cyan)" : "var(--magenta)";
  return (
    <a href={article.href} className="group block">
      <TiltCard className="p-5" accent={accent}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            <span
              className="signal-dot"
              style={{ background: accent, boxShadow: `0 0 14px ${accent}` }}
            />
            <Meta>{article.category}</Meta>
          </div>
          <span className="mono text-[13px] text-muted-foreground">{article.signal}</span>
        </div>
        <h3 className="display mt-6 max-w-[18rem] text-xl font-semibold leading-[1.05] text-foreground transition-colors duration-300 group-hover:text-signal">
          {article.title}
        </h3>
        <p className="mt-3 max-w-[26rem] text-base leading-6 text-ink-soft">{article.summary}</p>
        <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
          <Meta>{article.date}</Meta>
          <span className="flex items-center gap-1 text-[13px] uppercase tracking-[.16em] text-ink-dim transition-colors duration-300 group-hover:text-signal">
            {article.readTime} <ArrowUpRight size={13} />
          </span>
        </div>
      </TiltCard>
    </a>
  );
}

function SkinSwitcher({ skin, onChange }: { skin: Skin; onChange: (skin: Skin) => void }) {
  const options: { id: Skin; label: string; swatch: string }[] = [
    { id: "cyber", label: "cyberpunk", swatch: "linear-gradient(135deg,#b9ff00,#ff2fd0)" },
    { id: "holo", label: "holográfico", swatch: "linear-gradient(135deg,#a8f5ff,#ffb7f5,#d9ffb0)" },
  ];
  return (
    <div className="flex items-center gap-2" role="group" aria-label="Escolha de skin">
      {options.map((option) => (
        <button
          key={option.id}
          className="skin-chip"
          data-active={skin === option.id}
          aria-pressed={skin === option.id}
          onClick={() => onChange(option.id)}
        >
          <span className="skin-swatch" style={{ background: option.swatch }} />
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Index() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [skin, setSkin] = useState<Skin>("cyber");

  useEffect(() => {
    const saved = localStorage.getItem("labs-skin");
    if (saved === "holo" || saved === "cyber") setSkin(saved);
  }, []);

  useEffect(() => {
    localStorage.setItem("labs-skin", skin);
  }, [skin]);

  const allArticles = useMemo(
    () =>
      portal.articles.filter((article) =>
        `${article.title} ${article.summary} ${article.category}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [query],
  );

  const accentClass: Record<Accent, string> = {
    cyan: "text-cyan",
    lime: "text-signal",
    magenta: "text-magenta",
  };

  return (
    <div className="portal-shell" data-skin={skin}>
      <div className="aurora" />
      <div className="scanlines" />
      <div className="vignette" />

      <header className="topbar">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-4 lg:px-10">
          <a href="#top" className="flex items-center gap-4">
            <span className="logo-mark">
              <Terminal size={26} />
            </span>
            <span className="logo-word text-foreground">
              LABS<span className="text-signal">.</span>
            </span>
          </a>
          <nav className="desktop-only flex items-center gap-7 text-[12px] uppercase tracking-[.17em]">
            <a className="nav-link active" href="#artigos">
              Artigos
            </a>
            <a className="nav-link" href="#apps">
              Apps
            </a>
            <a className="nav-link" href="#learning-labs">
              Learning Labs
            </a>
            <a className="nav-link" href="#downloads">
              Downloads
            </a>
            <a className="nav-link" href="#acesso">
              Acesso dos alunos
            </a>

            <Link className="nav-link" to="/admin">
              Admin
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <div className="desktop-only">
              <SkinSwitcher skin={skin} onChange={setSkin} />
            </div>
            <button
              aria-label="Abrir menu"
              className="glass grid h-9 w-9 place-items-center text-ink-soft transition-colors duration-300 hover:text-signal md:hidden"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
            <a href="#acesso" className="btn-magic hidden sm:inline-flex">
              <LockKeyhole size={13} /> Entrar
            </a>
          </div>
        </div>
        {menuOpen && (
          <nav className="glass mx-4 mb-4 flex flex-col gap-4 p-5 text-sm uppercase tracking-[.16em] text-ink-soft md:hidden">
            <a href="#artigos" onClick={() => setMenuOpen(false)}>
              Artigos
            </a>
            <a href="#apps" onClick={() => setMenuOpen(false)}>
              Apps
            </a>
            <a href="#learning-labs" onClick={() => setMenuOpen(false)}>
              Learning Labs
            </a>
            <a href="#downloads" onClick={() => setMenuOpen(false)}>
              Downloads
            </a>
            <a href="#acesso" onClick={() => setMenuOpen(false)}>
              Acesso dos alunos
            </a>

            <div className="pt-1">
              <SkinSwitcher skin={skin} onChange={setSkin} />
            </div>
          </nav>
        )}
      </header>

      <div className="relative z-[1] border-b border-border bg-black/10 py-2.5">
        <div className="marquee gap-10 whitespace-nowrap text-[12px] uppercase tracking-[.24em]">
          {[0, 1].map((loop) => (
            <span key={loop} className="flex gap-10">
              <span>
                <Radio className="mr-2 inline-block h-3 w-3 text-signal" /> treinamento de alto nível // dev & devops  😎  
                desenvolvimento de apps com metodologias ágeis🚀🚀🚀  </span>
              <span>● consultoria e orientação em trabalhos acadêmicos  👨‍🎓 </span>
              <span>engenharia de software // data science     </span>
            </span>
          ))}
        </div>
   </div>

      <main id="top" className="relative z-[1] mx-auto max-w-[1500px] px-5 pb-24 pt-12 lg:px-10 lg:pt-20">
        <section className="grid gap-8 lg:grid-cols-[190px_minmax(0,1fr)_265px]">
          <aside className="desktop-only pt-2">
            <div className="section-label">índice do sistema</div>
            <div className="mt-7 space-y-5 text-[13px] uppercase tracking-[.13em] text-ink-dim">
              <a className="nav-link active block" href="#artigos">
                01 / Artigos
              </a>
              <a className="nav-link block" href="#apps">
                02 / Apps
              </a>
              <a className="nav-link block" href="#learning-labs">
                03 / Learning Labs
              </a>
              <a className="nav-link block" href="#acesso">
                04 / Acesso
              </a>
            </div>
            <div className="mt-20 border-l border-signal/50 pl-4 text-[13px] leading-5 text-ink-dim">
              <span className="text-signal">SKILLS</span>
              <br />Nossas especialidades são engenharia de software, ciência de dados, infraestrutura linux e windows, hardware e redes, e treinamento profisional dev & devops
            </div>
          </aside>

          <div className="min-w-0">
            <div className="mb-10 flex items-center justify-between">
              <div className="eyebrow flex items-center gap-2">
                <span className="signal-dot" /> {portal.site.eyebrow}
              </div>
              <div className="desktop-only mono text-[12px] text-muted-foreground">
                SYS.2026.08 // 001
              </div>
            </div>

            <div className="relative overflow-hidden border-b border-border pb-14">
              <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full border border-cyan/30 opacity-70 shadow-[0_0_100px_-35px_var(--cyan)]" />
              <h1
                className="glitch display max-w-3xl text-[clamp(3.2rem,9vw,8.5rem)] font-semibold leading-[.86] text-foreground"
                data-text={portal.site.title}
              >
                {portal.site.title}
                <br />
                <span className="text-glow text-[.64em] text-ink-soft">Tudo junto aqui.</span>
              </h1>
              <div className="mt-9 flex max-w-2xl flex-col justify-between gap-7 sm:flex-row sm:items-end">
                <p className="max-w-md text-lg leading-7 text-ink-soft">
                  {portal.site.description}
                </p>
                <a href="#artigos" className="btn-magic self-start sm:self-auto">
                  Abrir o radar <MoveUpRight size={14} />
                </a>
              </div>
            </div>

            <section id="artigos" className="scroll-mt-24 pt-10">
              <div className="mb-5 flex items-center justify-between">
                <div className="section-label flex-1">{portal.site.featuredLabel}</div>
                <div className="ml-5 flex items-center gap-2 border-b border-border pb-1 transition-colors duration-300 focus-within:border-signal">
                  <Search size={13} className="text-muted-foreground" />
                  <input
                    aria-label="Buscar artigos"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="buscar sinal"
                    className="w-24 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground sm:w-32"
                  />
                </div>
              </div>

              <a href={portal.featured.href} className="group block">
                <TiltCard
                  className="relative min-h-[300px] overflow-hidden p-7 sm:p-10"
                  accent="var(--signal)"
                >
                  <img
                    src={featuredImage}
                    alt=""
                    width={1280}
                    height={800}
                    className="absolute inset-0 h-full w-full object-cover opacity-45 transition duration-700 group-hover:scale-105 group-hover:opacity-60"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-void via-void/90 to-void/40" />
                  <div className="relative max-w-2xl">
                    <div className="flex items-center gap-3">
                      <Meta>{portal.featured.category}</Meta>
                      <span className="h-px w-8 bg-signal" />
                      <Meta>{portal.featured.date}</Meta>
                    </div>
                    <h2 className="display mt-12 max-w-xl text-4xl font-semibold leading-[.98] text-foreground sm:text-5xl">
                      {portal.featured.title}
                    </h2>
                    <p className="mt-5 max-w-lg text-base leading-6 text-ink-soft">
                      {portal.featured.summary}
                    </p>
                    <div className="mt-8 flex items-center gap-3 text-[13px] uppercase tracking-[.17em] text-signal">
                      Acessar{" "}
                      <ChevronRight
                        size={15}
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      />
                    </div>
                  </div>
                  <span className="absolute bottom-7 right-7 mono text-5xl font-bold text-ink/20 sm:bottom-10 sm:right-10">
                    {portal.featured.signal}
                  </span>
                </TiltCard>
              </a>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {allArticles.map((article, index) => (
                  <ArticleCard article={article} index={index} key={article.title} />
                ))}
              </div>
            </section>
          </div>

          <aside className="space-y-5 lg:pt-16">
            <div className="section-label">commits recentes</div>
            {portal.news.map((item) => (
              <div className="border-b border-border pb-5" key={item.title}>
                <div className="mb-3 flex justify-between">
                  <Meta>{item.category}</Meta>
                  <Meta>{item.date}</Meta>
                </div>
                <h3 className="display text-lg font-medium leading-tight text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-5 text-ink-dim">{item.summary}</p>
                <a
                  href="#artigos"
                  className="mt-3 inline-flex items-center gap-1 text-[12px] uppercase tracking-[.15em] text-ink-dim transition-colors duration-300 hover:text-signal"
                >
                  Acessar <ArrowUpRight size={12} />
                </a>
              </div>
            ))}
            <div className="glass glass-hover mt-8 p-5">
              <div className="flex items-center gap-2">
                <Command size={14} className="text-signal" />
                <Meta>Direto ao assunto</Meta>
              </div>
              <p className="mt-4 text-base leading-6 text-ink-soft">
                Toque em <span className="text-signal">labs.agent</span> para abrir o assistente de
                AI do portal.
              </p>
            </div>
          </aside>
        </section>

        <section id="apps" className="scroll-mt-24 border-t border-border pt-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="eyebrow">02 // Apps</div>
              <h2 className="display mt-3 text-4xl font-semibold text-foreground sm:text-5xl">
                Nossos aplicativos <span className="text-cyan">que fazem toda a diferença.</span>
              </h2>
            </div>
            <p className="max-w-xs text-base leading-6 text-ink-soft">
              A gente ensina o que sabe fazer. Somos professores especialistas, e devs. Nada de roteiros amadores.
            </p>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {portal.apps.map((app) => (
              <a href={app.href} key={app.title} className="group block">
                <TiltCard
                  className="min-h-[190px] p-6"
                  accent={
                    app.accent === "cyan"
                      ? "var(--cyan)"
                      : app.accent === "magenta"
                        ? "var(--magenta)"
                        : "var(--signal)"
                  }
                >
                  <div className="flex justify-between">
                    <Meta>{app.tag}</Meta>
                    <Cpu size={17} className={accentClass[app.accent as Accent]} />
                  </div>
                  <h3
                    className={`display mt-12 text-2xl font-semibold ${accentClass[app.accent as Accent]}`}
                  >
                    {app.title}
                  </h3>
                  <p className="mt-2 max-w-xs text-base leading-5 text-ink-soft">{app.summary}</p>
                  <ArrowUpRight
                    className="absolute bottom-5 right-5 text-muted-foreground transition-colors duration-300 group-hover:text-foreground"
                    size={16}
                  />
                </TiltCard>
              </a>
            ))}
          </div>
        </section>

        <section id="learning-labs" className="scroll-mt-24 border-t border-border pt-16">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <div className="eyebrow">03 // Learning Labs</div>
              <h2 className="display mt-3 max-w-md text-4xl font-semibold leading-[.95] text-foreground sm:text-5xl">
                Aprendizado em <span className="text-glow text-magenta">órbita.</span>
              </h2>
              <p className="mt-5 max-w-sm text-base leading-6 text-ink-soft">
                Trilhas curtas, práticas e visuais para construir repertório sem perder o pulso da
                turma.
              </p>
              <a
                href="#acesso"
                className="mt-7 inline-flex items-center gap-2 text-[13px] uppercase tracking-[.18em] text-signal"
              >
                ver minha trilha <ArrowUpRight size={14} />
              </a>
            </div>
            <div className="space-y-3">
              {portal.learningLabs.map((lab, index) => (
                <a href={lab.href} key={lab.title} className="group block">
                  <div className="glass glass-hover flex items-center gap-5 p-5">
                    <span className="mono text-sm text-muted-foreground">0{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="display text-xl font-medium text-foreground transition-colors duration-300 group-hover:text-signal">
                          {lab.title}
                        </h3>
                        <Meta>{lab.level}</Meta>
                      </div>
                      <p className="mt-1 text-sm text-ink-dim">{lab.summary}</p>
                      <div className="mt-4 flex items-center gap-3">
                        <div className="progress-track flex-1">
                          <span style={{ width: `${lab.progress}%` }} />
                        </div>
                        <Meta>{lab.progress}%</Meta>
                      </div>
                    </div>
                    <ChevronRight
                      size={17}
                      className="text-muted-foreground transition-all duration-300 group-hover:translate-x-1 group-hover:text-signal"
                    />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section id="downloads" className="scroll-mt-24 border-t border-border pt-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="eyebrow">04 // Downloads</div>
              <h2 className="display mt-3 text-4xl font-semibold text-foreground sm:text-5xl">
                Materiais para <span className="text-glow text-signal">levar com você.</span>
              </h2>
            </div>
            <p className="max-w-xs text-base leading-6 text-ink-soft">
              Kits, guias e datasets usados nos laboratórios — prontos para baixar e praticar.
            </p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {portal.downloads.map((item) => (
              <a href={item.href} key={item.title} download className="group block">
                <TiltCard className="h-full p-6">
                  <div className="flex items-center justify-between">
                    <Meta>{item.category}</Meta>
                    <span className="mono rounded-full border border-border px-3 py-1 text-[11px] uppercase tracking-[.16em] text-signal">
                      {item.format} · {item.size}
                    </span>
                  </div>
                  <h3 className="display mt-6 text-2xl font-semibold text-foreground transition-colors duration-300 group-hover:text-signal">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-base leading-6 text-ink-soft">{item.summary}</p>
                  <span className="mt-6 inline-flex items-center gap-2 text-[13px] uppercase tracking-[.18em] text-signal">
                    <Download size={14} className="transition-transform duration-300 group-hover:translate-y-0.5" />
                    baixar arquivo
                  </span>
                </TiltCard>
              </a>
            ))}
          </div>
        </section>

        <section id="acesso" className="scroll-mt-24 pt-16">

          <div className="glass relative overflow-hidden p-7 sm:p-10">
            <div className="pointer-events-none absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--signal)_18%,transparent),transparent_65%)]" />
            <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <div className="eyebrow flex items-center gap-2">
                  <LockKeyhole size={13} /> 05 // Área protegida
                </div>
                <h2 className="display mt-4 max-w-xl text-4xl font-semibold leading-[.96] text-foreground sm:text-6xl">
                  {portal.studentAccess.title}
                  <br />
                  <span className="text-signal">no seu ritmo.</span>
                </h2>
                <p className="mt-5 max-w-lg text-base leading-6 text-ink-soft">
                  {portal.studentAccess.summary}
                </p>
                <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3">
                  {portal.studentAccess.items.map((item) => (
                    <span
                      className="flex items-center gap-2 text-[13px] uppercase tracking-[.14em] text-ink-soft"
                      key={item}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-signal shadow-[0_0_10px_var(--signal)]" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <a href={portal.studentAccess.href} className="btn-magic justify-center">
                <Terminal size={14} /> Entrar no ambiente
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-[1] border-t border-border px-5 py-7 lg:px-10">
        <div className="mx-auto flex max-w-[1500px] flex-col justify-between gap-3 text-[12px] uppercase tracking-[.17em] text-ink-dim sm:flex-row">
          <span>LABS.EDU // feito para aprender construindo</span>
          <span className="flex items-center gap-2">
            <Sparkles size={12} className="text-signal" /> sinal estável // 2026
          </span>
        </div>
      </footer>

      <LabsAgent />
    </div>
  );
}
