import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clipboard,
  Code2,
  Database,
  ExternalLink,
  GitBranch,
  Play,
  Server,
  Sparkles,
} from "lucide-react";

type Step = {
  id: string;
  title: string;
  summary: string;
  goal: string;
  topics: string[];
  checklist: string[];
  code?: string;
  command?: string;
  icon: React.ElementType;
};

const STEPS: Step[] = [
  {
    id: "contexto",
    title: "Entenda o que vamos construir",
    summary: "Uma API REST de produtos com Spring Boot, PostgreSQL e Swagger.",
    goal: "Visualizar o caminho completo antes de escrever código.",
    topics: ["REST", "cliente-servidor", "JSON", "HTTP"],
    checklist: [
      "Entendi que o cliente chama a API por HTTP",
      "Sei que o recurso principal será Produto",
      "Reconheço GET, POST e DELETE como ações da API",
    ],
    icon: BookOpen,
  },
  {
    id: "projeto",
    title: "Gere o projeto no Spring Initializr",
    summary: "Comece com Java 17, Maven e as dependências certas.",
    goal: "Criar uma base executável e reproduzível.",
    topics: ["Java 17", "Maven", "Spring Initializr"],
    checklist: [
      "Escolhi Java 17",
      "Escolhi Maven e Spring Boot 3.x",
      "Adicionei Web, Spring Data JPA, PostgreSQL, Validation e Springdoc OpenAPI",
    ],
    command:
      "https://start.spring.io\n\nGroup: com.exemplo\nArtifact: aulafirjan\nName: aulafirjan",
    icon: Sparkles,
  },
  {
    id: "pom",
    title: "Confira o pom.xml",
    summary: "Dependências são o mapa técnico da aplicação.",
    goal: "Saber por que cada starter existe e quando ele entra no projeto.",
    topics: ["spring-boot-starter-web", "spring-boot-starter-data-jpa", "postgresql", "springdoc"],
    checklist: [
      "Web cria endpoints REST",
      "JPA conecta entidades ao banco",
      "PostgreSQL fornece o driver",
      "Springdoc gera Swagger UI",
    ],
    code: "<dependency>\n  <groupId>org.springframework.boot</groupId>\n  <artifactId>spring-boot-starter-web</artifactId>\n</dependency>\n\n<dependency>\n  <groupId>org.springframework.boot</groupId>\n  <artifactId>spring-boot-starter-data-jpa</artifactId>\n</dependency>",
    icon: Code2,
  },
  {
    id: "config",
    title: "Configure o PostgreSQL",
    summary: "Ligue a aplicação ao banco e defina a porta do servidor.",
    goal: "Executar a aplicação com uma configuração local clara.",
    topics: ["application.properties", "PostgreSQL", "JPA/Hibernate"],
    checklist: [
      "Criei o banco bdfirjan",
      "Configurei URL, usuário e senha",
      "Defini server.port=8080",
      "Usei ddl-auto=update apenas no ambiente de estudo",
    ],
    code: "server.port=8080\nspring.datasource.url=jdbc:postgresql://localhost:5432/bdfirjan\nspring.datasource.username=postgres\nspring.datasource.password=sua_senha\nspring.jpa.hibernate.ddl-auto=update\nspring.jpa.show-sql=true",
    icon: Database,
  },
  {
    id: "model",
    title: "Modele o recurso Produto",
    summary: "A entidade representa a tabela e os dados que a API manipula.",
    goal: "Mapear id, nome, fabricante e valor com JPA.",
    topics: ["@Entity", "@Id", "@GeneratedValue", "tabela"],
    checklist: [
      "Criei a classe ProdutoModel",
      "Marquei a classe com @Entity",
      "Gerei o id automaticamente",
      "Adicionei construtor vazio e getters/setters",
    ],
    code: '@Entity\n@Table(name = "tb_produto")\npublic class ProdutoModel {\n  @Id\n  @GeneratedValue(strategy = GenerationType.IDENTITY)\n  private Long id;\n  private String nome;\n  private String fabricante;\n  private Double valor;\n}',
    icon: Code2,
  },
  {
    id: "repository",
    title: "Crie o Repository",
    summary: "O Spring Data gera operações de persistência a partir de uma interface.",
    goal: "Consultar e salvar sem escrever SQL básico manualmente.",
    topics: ["JpaRepository", "persistência", "CRUD"],
    checklist: [
      "Criei ProdutoRepository",
      "Estendi JpaRepository<ProdutoModel, Long>",
      "Entendi que findAll, findById, save e deleteById já existem",
    ],
    code: "@Repository\npublic interface ProdutoRepository\n    extends JpaRepository<ProdutoModel, Long> {\n}",
    icon: Database,
  },
  {
    id: "service",
    title: "Organize a regra no Service",
    summary: "A camada de serviço separa regra de negócio do acesso HTTP.",
    goal: "Manter o código legível e preparado para evoluir.",
    topics: ["@Service", "injeção de dependência", "Optional"],
    checklist: [
      "Criei ProdutoService",
      "Injetei ProdutoRepository",
      "Implementei listarTodos e buscarPorId",
      "Implementei salvar e deletar",
    ],
    code: "@Service\npublic class ProdutoService {\n  private final ProdutoRepository repository;\n\n  public ProdutoService(ProdutoRepository repository) {\n    this.repository = repository;\n  }\n\n  public List<ProdutoModel> listarTodos() {\n    return repository.findAll();\n  }\n}",
    icon: Server,
  },
  {
    id: "controller",
    title: "Publique os endpoints REST",
    summary: "O Controller traduz requisições HTTP em operações do sistema.",
    goal: "Construir o CRUD essencial de produtos.",
    topics: ["@RestController", "@RequestMapping", "@GetMapping", "@PostMapping", "@DeleteMapping"],
    checklist: [
      "Criei ProdutoController",
      "Implementei GET /api/produtos",
      "Implementei GET /api/produtos/{id}",
      "Implementei POST /api/produtos",
      "Implementei DELETE /api/produtos/{id}",
    ],
    code: '@RestController\n@RequestMapping("/api/produtos")\npublic class ProdutoController {\n  @GetMapping\n  public ResponseEntity<List<ProdutoModel>> listar() {\n    return ResponseEntity.ok(service.listarTodos());\n  }\n\n  @PostMapping\n  public ResponseEntity<ProdutoModel> criar(@RequestBody ProdutoModel produto) {\n    return ResponseEntity.status(HttpStatus.CREATED)\n        .body(service.salvar(produto));\n  }\n}',
    icon: ExternalLink,
  },
  {
    id: "executar",
    title: "Execute e teste a API",
    summary: "Agora transforme o código em evidência funcionando.",
    goal: "Validar a aplicação por terminal e observar os dados no banco.",
    topics: ["mvnw", "curl", "status HTTP"],
    checklist: [
      "Executei ./mvnw spring-boot:run",
      "Testei GET no navegador ou curl",
      "Criei um produto com POST",
      "Confirmei resposta 201 no cadastro",
      "Testei a remoção com DELETE",
    ],
    command:
      './mvnw spring-boot:run\n\ncurl http://localhost:8080/api/produtos\n\ncurl -X POST http://localhost:8080/api/produtos \\\n  -H "Content-Type: application/json" \\\n  -d \'{"nome":"Notebook","fabricante":"Firjan","valor":2999.90}\'',
    icon: Play,
  },
  {
    id: "swagger",
    title: "Documente com Swagger e entregue",
    summary: "Finalize com documentação interativa, testes e uma pequena retrospectiva.",
    goal: "Deixar o projeto fácil de entender, demonstrar e continuar.",
    topics: ["OpenAPI 3", "Swagger UI", "testes", "README"],
    checklist: [
      "Acessei /swagger-ui/index.html",
      "Testei GET e POST pelo Swagger",
      "Escrevi um README com como executar",
      "Adicionei pelo menos um teste automatizado",
      "Registrei o que aprendi e o próximo passo",
    ],
    command: "http://localhost:8080/swagger-ui/index.html",
    icon: GitBranch,
  },
];

const STORAGE_KEY = "ti-spring-boot-trail-progress";

const SpringBootTrail: React.FC = () => {
  const [aberta, setAberta] = useState("contexto");
  const [concluidas, setConcluidas] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [itensMarcados, setItensMarcados] = useState<Record<string, string[]>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`${STORAGE_KEY}-checklist`) || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  });
  const [copiado, setCopiado] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(concluidas));
  }, [concluidas]);
  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}-checklist`, JSON.stringify(itensMarcados));
  }, [itensMarcados]);

  const progresso = useMemo(
    () => Math.round((concluidas.length / STEPS.length) * 100),
    [concluidas],
  );
  const alternarConclusao = (id: string) =>
    setConcluidas((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id],
    );
  const alternarChecklist = (stepId: string, item: string) =>
    setItensMarcados((atual) => {
      const itens = atual[stepId] || [];
      return {
        ...atual,
        [stepId]: itens.includes(item) ? itens.filter((valor) => valor !== item) : [...itens, item],
      };
    });
  const copiar = async (id: string, texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(id);
      window.setTimeout(() => setCopiado(null), 1600);
    } catch {
      setCopiado(null);
    }
  };

  return (
    <div className="space-y-5">
      <section className="card card-glow">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <span className="hero-eyebrow">
              <Sparkles className="h-3.5 w-3.5" /> LABORATÓRIO GUIADO · FIRJAN
            </span>
            <h2 className="text-2xl md:text-3xl font-bold title-glow mt-2">
              Construa sua primeira API Spring Boot
            </h2>
            <p className="text-sm txt-dim mt-2 max-w-3xl">
              Uma trilha prática do projeto vazio até uma API REST de produtos com PostgreSQL, JPA e
              Swagger. Abra cada etapa, execute o passo e marque o que concluiu.
            </p>
          </div>
          <div className="min-w-[220px] rounded-2xl glass p-4">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="txt-dim">Progresso da trilha</span>
              <strong className="neon-lime">{progresso}%</strong>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-lime-300 transition-all"
                style={{ width: `${progresso}%` }}
              />
            </div>
            <p className="text-xs txt-faint mt-2">
              {concluidas.length} de {STEPS.length} etapas concluídas
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-5">
          <span className="chip-info">
            <Code2 className="h-3.5 w-3.5 neon" /> Java 17
          </span>
          <span className="chip-info">
            <Database className="h-3.5 w-3.5 neon-lime" /> PostgreSQL
          </span>
          <span className="chip-info">
            <Server className="h-3.5 w-3.5 neon-violet" /> Spring Data JPA
          </span>
          <span className="chip-info">
            <ExternalLink className="h-3.5 w-3.5 neon-amber" /> Swagger
          </span>
        </div>
      </section>

      <section className="space-y-3" aria-label="Etapas da trilha Spring Boot">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          const isOpen = aberta === step.id;
          const done = concluidas.includes(step.id);
          return (
            <article
              key={step.id}
              className={`card transition-colors ${isOpen ? "border-cyan-300/40" : "border-white/10"} ${done ? "opacity-90" : ""}`}
            >
              <button
                type="button"
                className="w-full text-left"
                onClick={() => setAberta(isOpen ? "" : step.id)}
                aria-expanded={isOpen}
              >
                <div className="flex items-start gap-3">
                  <div className={`rounded-xl glass p-3 shrink-0 ${done ? "neon-lime" : "neon"}`}>
                    {done ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs txt-faint">
                        ETAPA {String(index + 1).padStart(2, "0")}
                      </span>
                      {done && <span className="badge-ok">Concluída</span>}
                    </div>
                    <h3 className="font-semibold mt-1">{step.title}</h3>
                    <p className="text-sm txt-dim mt-1">{step.summary}</p>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 txt-dim transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </div>
              </button>
              {isOpen && (
                <div className="mt-5 pt-5 border-t divider space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="lg:col-span-2">
                      <p className="text-sm">
                        <strong className="neon-lime">Objetivo:</strong> {step.goal}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {step.topics.map((topic) => (
                          <span key={topic} className="chip-tag">
                            {topic}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl glass p-3 text-sm">
                      <p className="text-xs uppercase tracking-wider txt-faint">
                        Resultado esperado
                      </p>
                      <p className="mt-1 txt-dim">
                        Ao terminar, você terá uma parte funcional do projeto Firjan pronta para a
                        próxima etapa.
                      </p>
                    </div>
                  </div>
                  {step.code && (
                    <div className="relative">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs txt-faint">Código para estudar</span>
                        <button
                          type="button"
                          className="btn-ghost text-xs"
                          onClick={() => copiar(`${step.id}-code`, step.code || "")}
                        >
                          {copiado === `${step.id}-code` ? (
                            <Check className="h-3.5 w-3.5 neon-lime" />
                          ) : (
                            <Clipboard className="h-3.5 w-3.5" />
                          )}{" "}
                          {copiado === `${step.id}-code` ? "Copiado" : "Copiar"}
                        </button>
                      </div>
                      <pre className="rounded-xl bg-black/30 border border-white/10 p-4 overflow-x-auto text-xs leading-5 txt-dim">
                        <code>{step.code}</code>
                      </pre>
                    </div>
                  )}
                  {step.command && (
                    <div className="relative">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs txt-faint">Execute ou acesse</span>
                        <button
                          type="button"
                          className="btn-ghost text-xs"
                          onClick={() => copiar(`${step.id}-command`, step.command || "")}
                        >
                          {copiado === `${step.id}-command` ? (
                            <Check className="h-3.5 w-3.5 neon-lime" />
                          ) : (
                            <Clipboard className="h-3.5 w-3.5" />
                          )}{" "}
                          {copiado === `${step.id}-command` ? "Copiado" : "Copiar"}
                        </button>
                      </div>
                      <pre className="rounded-xl bg-black/30 border border-white/10 p-4 overflow-x-auto text-xs leading-5 txt-dim">
                        <code>{step.command}</code>
                      </pre>
                    </div>
                  )}
                  <div className="rounded-xl glass p-4">
                    <p className="text-sm font-semibold mb-3">Checklist da etapa</p>
                    <div className="space-y-2">
                      {step.checklist.map((item) => (
                        <label
                          key={item}
                          className="flex items-start gap-2 text-sm txt-dim cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            className="mt-1 accent-cyan-400"
                            checked={Boolean(itensMarcados[step.id]?.includes(item))}
                            onChange={() => alternarChecklist(step.id, item)}
                            aria-label={item}
                          />
                          <span>{item}</span>
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      className={`mt-4 ${done ? "btn-secondary" : "btn-primary"} text-sm`}
                      onClick={() => alternarConclusao(step.id)}
                    >
                      {done ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" /> Reabrir etapa
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4" /> Marcar etapa como concluída
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
};

export default SpringBootTrail;
