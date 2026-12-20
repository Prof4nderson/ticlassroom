import fs from "node:fs";
import path from "node:path";

const project = "/home/ubuntu/spring-boot-aula-visual";
const source = "/home/ubuntu/upload/labs-main-extracted/labs-main";

const ensure = (directory) => fs.mkdirSync(directory, { recursive: true });
const copy = (from, to) => {
  ensure(path.dirname(to));
  fs.copyFileSync(from, to);
};

const currentHome = path.join(project, "client/src/pages/Home.tsx");
let home = fs.readFileSync(path.join(source, "src/routes/index.tsx"), "utf8");

home = home.replace('import { createFileRoute, Link } from "@tanstack/react-router";\n', "");
home = home.replace('import featuredImage from "@/assets/labs-featured.jpg";\n', 'const featuredImage = "/manus-storage/labs-featured_8dd0b843.jpg";\n');
home = home.replace('import LabsAgent from "@/components/LabsAgent";\n', 'import LabsAgent from "@/components/LabsAgent";\nimport { games, tracks, visualLabs } from "@/data/labCatalog";\n');
home = home.replace(/export const Route = createFileRoute\("\/"\)\(\{[\s\S]*?\n\}\);\n/, "");
home = home.replace("function Index() {", "export default function Home() {");
home = home.replace('text-[12px] uppercase tracking-[.17em]">', 'text-[14px] uppercase tracking-[.17em]">');
home = home.replace('text-sm uppercase tracking-[.16em] text-ink-soft md:hidden', 'text-base uppercase tracking-[.16em] text-ink-soft md:hidden');

const desktopAdmin = /\s*<Link className="nav-link" to="\/admin">[\s\S]*?<\/Link>/;
home = home.replace(desktopAdmin, "");
home = home.replace(/\s*<a className="nav-link" href="#acesso">\s*Acesso dos alunos\s*<\/a>/g, "");
home = home.replace(/\s*<a href="#acesso" onClick=\{\(\) => setMenuOpen\(false\)\}>\s*Acesso dos alunos\s*<\/a>/g, "");
home = home.replace('<a href="#acesso" className="btn-magic hidden sm:inline-flex">\n              <LockKeyhole size={13} /> Entrar\n            </a>', '<a href="#trilhas" className="btn-magic hidden sm:inline-flex">\n              <Terminal size={13} /> Explorar trilhas\n            </a>');
home = home.replace('<a href="#acesso"\n                className="mt-7 inline-flex items-center gap-2 text-[13px] uppercase tracking-[.18em] text-signal"', '<a href="#trilhas"\n                className="mt-7 inline-flex items-center gap-2 text-[13px] uppercase tracking-[.18em] text-signal"');

home = home.replace(`              <a className="nav-link block" href="#learning-labs">\n                03 / Learning Labs\n              </a>\n              <a className="nav-link block" href="#acesso">\n                04 / Acesso\n              </a>`, `              <a className="nav-link block" href="#learning-labs">\n                03 / Learning Labs\n              </a>\n              <a className="nav-link block" href="#html-games">\n                04 / HTML Games\n              </a>\n              <a className="nav-link block" href="#trilhas">\n                05 / Trilhas\n              </a>`);

const newSections = `
        <section id="visual-labs" className="scroll-mt-24 border-t border-border pt-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="eyebrow">04 // Visual Labs</div>
              <h2 className="display mt-3 text-4xl font-semibold text-foreground sm:text-5xl">
                Conceitos que <span className="text-glow text-cyan">ganham forma.</span>
              </h2>
            </div>
            <p className="max-w-xs text-base leading-6 text-ink-soft">
              Cada card abre um laboratório HTML independente, pronto para explorar no navegador.
            </p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visualLabs.map((lab, index) => (
              <a href={lab.href} key={lab.title} className="group block">
                <TiltCard className="h-full p-5" accent={index % 2 ? "var(--cyan)" : "var(--magenta)"}>
                  <div className="flex items-start justify-between gap-4">
                    <Meta>HTML / Visual Lab</Meta>
                    <span className="mono text-[12px] text-muted-foreground">0{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="display mt-9 text-xl font-semibold leading-tight text-foreground transition-colors duration-300 group-hover:text-cyan">
                    {lab.title}
                  </h3>
                  <p className="mt-3 text-sm leading-5 text-ink-soft">{lab.summary}</p>
                  <span className="mt-6 inline-flex items-center gap-2 text-[12px] uppercase tracking-[.16em] text-cyan">
                    abrir laboratório <ArrowUpRight size={13} />
                  </span>
                </TiltCard>
              </a>
            ))}
          </div>
        </section>
        <section id="html-games" className="scroll-mt-24 border-t border-border pt-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="eyebrow">05 // HTML Games</div>
              <h2 className="display mt-3 text-4xl font-semibold text-foreground sm:text-5xl">
                Aprender também pode <span className="text-glow text-signal">ser jogo.</span>
              </h2>
            </div>
            <p className="max-w-xs text-base leading-6 text-ink-soft">
              Jogos HTML do laboratório para praticar raciocínio, segurança e resolução de problemas.
            </p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((game, index) => (
              <a href={game.href} key={game.title} className="group block">
                <TiltCard className="h-full p-6" accent={index % 2 ? "var(--signal)" : "var(--magenta)"}>
                  <div className="flex items-center justify-between">
                    <Meta>Jogo HTML</Meta>
                    <span className="mono text-[12px] text-muted-foreground">PLAY 0{index + 1}</span>
                  </div>
                  <h3 className="display mt-12 text-2xl font-semibold text-foreground transition-colors duration-300 group-hover:text-signal">
                    {game.title}
                  </h3>
                  <p className="mt-2 text-base leading-5 text-ink-soft">{game.summary}</p>
                  <span className="mt-6 inline-flex items-center gap-2 text-[12px] uppercase tracking-[.16em] text-signal">
                    jogar agora <ArrowUpRight size={13} />
                  </span>
                </TiltCard>
              </a>
            ))}
          </div>
        </section>
        <section id="trilhas" className="scroll-mt-24 border-t border-border pt-16">
          <div className="grid gap-10 lg:grid-cols-[.9fr_1.6fr]">
            <div>
              <div className="eyebrow">06 // Trilhas customizáveis</div>
              <h2 className="display mt-3 max-w-md text-4xl font-semibold leading-[.95] text-foreground sm:text-5xl">
                Monte seu <span className="text-glow text-magenta">próximo percurso.</span>
              </h2>
              <p className="mt-5 max-w-sm text-base leading-6 text-ink-soft">
                Escolha uma trilha e avance por módulos curtos. A primeira rota já está pronta: SpringBoot.
              </p>
              <div className="mt-7 flex flex-wrap gap-2">
                {tracks.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    className="skin-chip"
                    data-active={track.id === tracks[0].id}
                    onClick={() => document.getElementById('track-' + track.id)?.scrollIntoView({ behavior: "smooth", block: "nearest" })}
                  >
                    {track.title}
                  </button>
                ))}
              </div>
            </div>
            <div id={'track-' + tracks[0].id} className="glass p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <Meta>Trilha ativa</Meta>
                  <h3 className="display mt-3 text-3xl font-semibold text-foreground">{tracks[0].title}</h3>
                  <p className="mt-2 max-w-xl text-base leading-6 text-ink-soft">{tracks[0].summary}</p>
                </div>
                <span className="mono text-[12px] uppercase tracking-[.16em] text-signal">{tracks[0].items.length} módulos</span>
              </div>
              <div className="mt-7 space-y-3">
                {tracks[0].items.map((item, index) => (
                  <a href={item.href} key={item.title} className="group flex items-center gap-4 border-t border-border py-4">
                    <span className="mono text-sm text-muted-foreground">0{index + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="display block text-lg font-medium text-foreground transition-colors duration-300 group-hover:text-signal">{item.title}</span>
                      <span className="mt-1 block text-sm text-ink-dim">{item.summary}</span>
                    </span>
                    <ChevronRight size={16} className="text-muted-foreground transition-all duration-300 group-hover:translate-x-1 group-hover:text-signal" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
`;

home = home.replace('        <section id="downloads"', `${newSections}        <section id="downloads"`);
fs.writeFileSync(currentHome, home, "utf8");

copy(path.join(source, "src/styles.css"), path.join(project, "client/src/index.css"));
copy(path.join(source, "src/components/LabsAgent.tsx"), path.join(project, "client/src/components/LabsAgent.tsx"));
copy(path.join(source, "src/data/portal.json"), path.join(project, "client/src/data/portal.json"));

const publicLabs = path.join(project, "client/public/labs");
for (const directory of ["VisualLabs", "Games"]) {
  const fromDir = path.join(source, "public/labs", directory);
  const toDir = path.join(publicLabs, directory);
  ensure(toDir);
  for (const file of fs.readdirSync(fromDir)) {
    if (file.endsWith(".html")) copy(path.join(fromDir, file), path.join(toDir, file));
  }
}
copy(path.join(source, "public/labs/01logica.html"), path.join(publicLabs, "01logica.html"));
copy(path.join(source, "public/instructions.html"), path.join(project, "client/public/instructions.html"));

const trackDir = path.join(publicLabs, "trilhasb");
ensure(trackDir);
const presentationDir = path.join(project, "presentation");
const presentationFiles = fs.readdirSync(presentationDir).filter((file) => file.endsWith(".html"));
for (const file of presentationFiles) {
  copy(path.join(presentationDir, file), path.join(trackDir, file));
}

const titleFromFilename = (filename) => filename
  .replace(/\.html$/i, "")
  .replace(/([a-z])([A-Z])/g, "$1 $2")
  .replace(/[_-]+/g, " ")
  .replace(/\bVisual\b/gi, "")
  .replace(/\bVsual\b/gi, "")
  .replace(/\bGame\b/gi, "")
  .replace(/\bindexgames\b/gi, "")
  .replace(/\s+/g, " ")
  .trim()
  .replace(/\b\w/g, (letter) => letter.toUpperCase());

const visualFiles = fs.readdirSync(path.join(source, "public/labs/VisualLabs")).filter((file) => file.endsWith(".html")).sort();
const gameFiles = fs.readdirSync(path.join(source, "public/labs/Games")).filter((file) => file.endsWith(".html") && file !== "indexgames.html").sort();
const presentationOrder = ["cover.html", "problem_intro.html", "definition.html", "features.html", "starters.html", "anatomy.html", "rest_endpoint.html", "layers.html", "request_flow.html", "di_ioc.html", "external_config.html", "observability_conclusion.html"];
const presentationTitles = {
  cover: "Capa — do zero à arquitetura",
  problem_intro: "Menos decisões repetitivas",
  definition: "A definição em uma linha",
  features: "Sete atalhos fundamentais",
  starters: "Starters são kits de intenção",
  anatomy: "Anatomia da aplicação",
  rest_endpoint: "O primeiro endpoint REST",
  layers: "Arquitetura em camadas",
  request_flow: "Ciclo de uma requisição",
  di_ioc: "Inversão de Controle e Beans",
  external_config: "Configuração externa",
  observability_conclusion: "Qualidade e próximos passos",
};
const catalog = `export type LabItem = { title: string; summary: string; href: string };\n\nexport const visualLabs: LabItem[] = ${JSON.stringify(visualFiles.map((file) => ({ title: titleFromFilename(file), summary: "Laboratório visual interativo disponível para explorar no navegador.", href: `/labs/VisualLabs/${file}` })), null, 2)};\n\nexport const games: LabItem[] = ${JSON.stringify(gameFiles.map((file) => ({ title: titleFromFilename(file), summary: "Jogo HTML interativo para praticar raciocínio e resolução de problemas.", href: `/labs/Games/${file}` })), null, 2)};\n\nexport const tracks = [\n  {\n    id: "springboot",\n    title: "SpringBoot",\n    summary: "Nossa trilha visual para entender o ecossistema, a arquitetura e a construção de uma API Spring Boot.",\n    items: ${JSON.stringify(presentationOrder.map((file) => ({ title: presentationTitles[file.replace(/\.html$/, "")], summary: "Aula visual em HTML sobre Spring Boot.", href: `/labs/trilhasb/${file}` })), null, 2)}\n  }\n] as const;\n`;
fs.writeFileSync(path.join(project, "client/src/data/labCatalog.ts"), catalog, "utf8");
