import React, { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Code2,
  Database,
  Flame,
  RotateCcw,
  Server,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";

type Nivel = "facil" | "intermediario" | "avancado";
type TrilhaId = "java" | "spring-boot" | "sql";
type Desafio = { pergunta: string; resposta: string; dica: string; explicacao: string };

type Trilha = {
  id: TrilhaId;
  nome: string;
  subtitulo: string;
  descricao: string;
  cor: string;
  icone: React.ElementType;
  desafios: Record<Nivel, Desafio[]>;
};

const trilhas: Trilha[] = [
  {
    id: "java",
    nome: "Java",
    subtitulo: "Fundamentos e orientação a objetos",
    descricao: "Pratique sintaxe, coleções, classes e os fundamentos da linguagem Java.",
    cor: "trainer-java",
    icone: Code2,
    desafios: {
      facil: [
        {
          pergunta: "Qual palavra-chave declara uma classe em Java?",
          resposta: "class",
          dica: "É a palavra usada antes do nome da classe.",
          explicacao: "A declaração começa com class NomeDaClasse.",
        },
        {
          pergunta: "Qual é o tipo primitivo usado para números inteiros?",
          resposta: "int",
          dica: "É a abreviação de integer.",
          explicacao: "int armazena números inteiros de 32 bits.",
        },
        {
          pergunta: "Qual palavra-chave cria uma constante em Java?",
          resposta: "final",
          dica: "Ela impede uma nova atribuição à variável.",
          explicacao: "final torna a referência ou valor não reatribuível.",
        },
      ],
      intermediario: [
        {
          pergunta: "Qual interface representa uma lista ordenada em Java?",
          resposta: "List",
          dica: "Pense nas interfaces do pacote java.util.",
          explicacao: "List representa uma coleção ordenada que pode conter duplicidades.",
        },
        {
          pergunta: "Qual modificador impede que uma classe seja herdada?",
          resposta: "final",
          dica: "Também pode ser usado em métodos e variáveis.",
          explicacao: "Uma classe final não pode ser estendida.",
        },
        {
          pergunta: "Qual interface é usada para ordenar objetos sob demanda?",
          resposta: "Comparator",
          dica: "Ela permite uma regra de ordenação externa.",
          explicacao: "Comparator define compare para ordenar sem alterar a classe do objeto.",
        },
        {
          pergunta: "Qual recurso transforma uma coleção em um fluxo de processamento?",
          resposta: "Stream",
          dica: "Ele aparece em collection.stream().",
          explicacao: "Streams permitem map, filter e reduce de forma declarativa.",
        },
      ],
      avancado: [
        {
          pergunta: "Qual mecanismo permite executar código após o bloco try, mesmo com exceção?",
          resposta: "finally",
          dica: "Ele vem depois de catch.",
          explicacao: "O bloco finally é executado após try/catch para liberar recursos.",
        },
        {
          pergunta: "Qual palavra-chave garante visibilidade entre threads para um campo?",
          resposta: "volatile",
          dica: "Ela não substitui operações atômicas.",
          explicacao: "volatile garante leitura do valor mais recente entre threads.",
        },
        {
          pergunta: "Qual princípio SOLID indica depender de abstrações?",
          resposta: "DIP",
          dica: "É o último princípio da sigla.",
          explicacao:
            "O Dependency Inversion Principle reduz acoplamento a implementações concretas.",
        },
      ],
    },
  },
  {
    id: "spring-boot",
    nome: "Spring Boot",
    subtitulo: "APIs e aplicações prontas para produção",
    descricao: "Treine conceitos de injeção de dependência, controllers e configuração de APIs.",
    cor: "trainer-spring",
    icone: Server,
    desafios: {
      facil: [
        {
          pergunta: "Qual anotação marca uma classe como controller REST?",
          resposta: "@RestController",
          dica: "Ela combina controller com resposta no corpo HTTP.",
          explicacao: "@RestController indica que os métodos retornam dados diretamente.",
        },
        {
          pergunta: "Qual arquivo é tradicionalmente usado para configurações da aplicação?",
          resposta: "application.properties",
          dica: "Ele fica em src/main/resources.",
          explicacao: "application.properties centraliza configurações como porta e datasource.",
        },
        {
          pergunta: "Qual anotação marca uma classe como componente de serviço?",
          resposta: "@Service",
          dica: "Ela representa a camada de regras de negócio.",
          explicacao: "@Service registra a classe como bean de serviço no contexto Spring.",
        },
      ],
      intermediario: [
        {
          pergunta: "Qual anotação injeta uma dependência gerenciada pelo Spring?",
          resposta: "@Autowired",
          dica: "O container resolve o objeto automaticamente.",
          explicacao: "@Autowired solicita injeção de dependência pelo contexto Spring.",
        },
        {
          pergunta: "Qual anotação mapeia requisições GET em um método?",
          resposta: "@GetMapping",
          dica: "Começa com a letra do verbo HTTP.",
          explicacao: "@GetMapping vincula um método a requisições HTTP GET.",
        },
        {
          pergunta: "Qual anotação valida o corpo JSON recebido?",
          resposta: "@Valid",
          dica: "Ela ativa Bean Validation no parâmetro.",
          explicacao: "@Valid dispara as regras declaradas no DTO.",
        },
        {
          pergunta: "Qual camada normalmente acessa o banco com Spring Data?",
          resposta: "Repository",
          dica: "Ela costuma ser uma interface.",
          explicacao: "Repositories encapsulam a persistência e podem estender JpaRepository.",
        },
      ],
      avancado: [
        {
          pergunta: "Qual anotação inicia uma aplicação Spring Boot?",
          resposta: "@SpringBootApplication",
          dica: "Ela reúne três responsabilidades em uma anotação.",
          explicacao: "Ela combina configuração, scan de componentes e auto-configuração.",
        },
        {
          pergunta: "Qual anotação demarca uma transação?",
          resposta: "@Transactional",
          dica: "Ela pertence ao suporte de transações do Spring.",
          explicacao: "@Transactional controla commit e rollback da operação.",
        },
        {
          pergunta: "Qual mecanismo protege endpoints com tokens assinados?",
          resposta: "JWT",
          dica: "É um padrão de token compacto.",
          explicacao: "JWT transporta claims assinadas para autenticação stateless.",
        },
      ],
    },
  },
  {
    id: "sql",
    nome: "SQL",
    subtitulo: "Consultas, dados e modelagem",
    descricao: "Resolva desafios de consultas, filtros, joins e manipulação de dados relacionais.",
    cor: "trainer-sql",
    icone: Database,
    desafios: {
      facil: [
        {
          pergunta: "Qual comando consulta registros de uma tabela?",
          resposta: "SELECT",
          dica: "É o comando mais usado para leitura.",
          explicacao: "SELECT recupera dados de uma ou mais tabelas.",
        },
        {
          pergunta: "Qual cláusula filtra os registros retornados?",
          resposta: "WHERE",
          dica: "Ela vem depois de FROM.",
          explicacao: "WHERE limita as linhas conforme uma condição.",
        },
        {
          pergunta: "Qual comando adiciona uma nova linha?",
          resposta: "INSERT",
          dica: "Ele vem acompanhado de INTO.",
          explicacao: "INSERT INTO grava novos registros em uma tabela.",
        },
      ],
      intermediario: [
        {
          pergunta: "Qual comando combina linhas relacionadas de duas tabelas?",
          resposta: "JOIN",
          dica: "Pode ser INNER, LEFT ou RIGHT.",
          explicacao: "JOIN combina tabelas a partir de uma condição relacionada.",
        },
        {
          pergunta: "Qual cláusula agrupa resultados para funções como COUNT?",
          resposta: "GROUP BY",
          dica: "Ela vem antes de HAVING.",
          explicacao: "GROUP BY cria grupos para agregações.",
        },
        {
          pergunta: "Qual cláusula filtra grupos após uma agregação?",
          resposta: "HAVING",
          dica: "É parecida com WHERE, mas para grupos.",
          explicacao: "HAVING filtra resultados produzidos por GROUP BY.",
        },
        {
          pergunta: "Qual palavra elimina duplicidades no SELECT?",
          resposta: "DISTINCT",
          dica: "Ela aparece logo após SELECT.",
          explicacao: "DISTINCT retorna apenas combinações únicas.",
        },
      ],
      avancado: [
        {
          pergunta: "Qual índice garante que não existam valores duplicados?",
          resposta: "UNIQUE",
          dica: "É uma restrição de unicidade.",
          explicacao: "UNIQUE impede duplicidade na coluna ou conjunto de colunas.",
        },
        {
          pergunta: "Qual comando confirma uma transação?",
          resposta: "COMMIT",
          dica: "Ele torna as alterações permanentes.",
          explicacao: "COMMIT confirma as operações realizadas na transação.",
        },
        {
          pergunta: "Qual forma normal reduz dependências parciais?",
          resposta: "2NF",
          dica: "É a segunda forma normal.",
          explicacao: "A 2NF remove dependências parciais em chaves compostas.",
        },
      ],
    },
  },
];

const niveis: { id: Nivel; nome: string; cor: string }[] = [
  { id: "facil", nome: "Fácil", cor: "neon-lime" },
  { id: "intermediario", nome: "Intermediário", cor: "neon" },
  { id: "avancado", nome: "Avançado", cor: "neon-violet" },
];

const normalizar = (texto: string) => texto.trim().toLowerCase().replace(/\s+/g, " ");

type TrainerHubProps = { onScoreChange?: (score: number) => void };

const TrainerHub: React.FC<TrainerHubProps> = ({ onScoreChange }) => {
  const [trilhaId, setTrilhaId] = useState<TrilhaId | null>(null);
  const [nivel, setNivel] = useState<Nivel>("facil");
  const [indice, setIndice] = useState(0);
  const [resposta, setResposta] = useState("");
  const [resultado, setResultado] = useState<"certo" | "errado" | null>(null);
  const [pontuacao, setPontuacao] = useState(0);
  const [progressoCarregado, setProgressoCarregado] = useState(false);
  const [ultimaPontuacaoSalva, setUltimaPontuacaoSalva] = useState(0);

  useEffect(() => {
    api.get('/api/progresso/meu')
      .then(({ data }) => {
        const salva = Number(data?.trainerPontuacao) || 0;
        setUltimaPontuacaoSalva(salva);
        setPontuacao((atual) => Math.max(atual, salva));
      })
      .catch(() => undefined)
      .finally(() => setProgressoCarregado(true));
  }, []);

  useEffect(() => {
    onScoreChange?.(pontuacao);
    // Só persiste depois de carregar e nunca regrede: uma abertura rápida do
    // Trainer (estado ainda 0) não pode apagar os pontos já ganhos.
    if (!progressoCarregado) return;
    const paraSalvar = Math.max(pontuacao, ultimaPontuacaoSalva);
    if (paraSalvar === ultimaPontuacaoSalva && pontuacao === ultimaPontuacaoSalva) return;
    setUltimaPontuacaoSalva(paraSalvar);
    api.put('/api/progresso/meu', { trainerPontuacao: paraSalvar }).catch(() => undefined);
  }, [onScoreChange, pontuacao, progressoCarregado, ultimaPontuacaoSalva]);

  const trilha = trilhas.find((item) => item.id === trilhaId);
  const desafios = useMemo(() => trilha?.desafios[nivel] ?? [], [trilha, nivel]);
  const desafio = desafios[indice];

  const iniciar = (id: TrilhaId, novoNivel: Nivel = nivel) => {
    setTrilhaId(id);
    setNivel(novoNivel);
    setIndice(0);
    setResposta("");
    setResultado(null);
  };
  const trocarNivel = (novoNivel: Nivel) => {
    setNivel(novoNivel);
    setIndice(0);
    setResposta("");
    setResultado(null);
  };
  const responder = () => {
    if (!desafio || resultado || !resposta.trim()) return;
    const certo = normalizar(resposta) === normalizar(desafio.resposta);
    setResultado(certo ? "certo" : "errado");
    if (certo) setPontuacao((valor) => valor + 1);
  };
  const proximo = () => {
    if (indice + 1 >= desafios.length) return;
    setIndice((valor) => valor + 1);
    setResposta("");
    setResultado(null);
  };

  if (!trilha || !desafio) {
    return (
      <div className="trainer-page space-y-6">
        <section className="trainer-intro card">
          <div>
            <span className="hero-eyebrow">
              <Sparkles className="h-3.5 w-3.5" /> LABORATÓRIO DE PRÁTICA
            </span>
            <h2>
              Escolha seu <span>Trainer</span>
            </h2>
            <p>
              Aprenda praticando com desafios rápidos e feedback imediato, no mesmo estilo do
              projeto de referência.
            </p>
          </div>
          <div className="trainer-intro-badge">
            <Trophy />
            <strong>3 trilhas</strong>
            <small>Java · Spring Boot · SQL</small>
          </div>
        </section>
        <div className="trainer-levels card">
          <div>
            <p className="text-xs uppercase tracking-wider txt-dim">Nível da sessão</p>
            <h3>Comece no seu ritmo</h3>
          </div>
          <div className="trainer-level-buttons">
            {niveis.map((item) => (
              <button
                key={item.id}
                onClick={() => trocarNivel(item.id)}
                className={`trainer-level ${nivel === item.id ? "trainer-level-active" : ""}`}
              >
                <span className={item.cor}>{item.nome}</span>
              </button>
            ))}
          </div>
        </div>
        <section className="trainer-grid">
          {trilhas.map((item) => {
            const Icon = item.icone;
            const totalDesafios = Object.values(item.desafios).flat().length;
            return (
              <article key={item.id} className={`trainer-card card ${item.cor}`}>
                <div className="trainer-card-icon">
                  <Icon />
                </div>
                <div className="trainer-card-copy">
                  <span className="trainer-card-kicker">TRAINER</span>
                  <h3>{item.nome}</h3>
                  <p className="txt-dim">{item.subtitulo}</p>
                  <p className="trainer-description">{item.descricao}</p>
                  <div className="trainer-card-footer">
                    <span>
                      {totalDesafios} desafios · {item.desafios[nivel].length} no nível atual
                    </span>
                    <button onClick={() => iniciar(item.id)} className="btn-primary">
                      Começar <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    );
  }

  const Icon = trilha.icone;
  return (
    <div className="trainer-session space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button onClick={() => setTrilhaId(null)} className="btn-ghost">
          <ChevronLeft className="h-4 w-4" /> Todas as trilhas
        </button>
        <span className="badge-neon">
          <Flame className="h-3.5 w-3.5" /> {pontuacao} ponto(s)
        </span>
      </div>
      <div className={`trainer-session-header ${trilha.cor}`}>
        <div className="trainer-card-icon">
          <Icon />
        </div>
        <div>
          <span className="trainer-card-kicker">{trilha.nome} TRAINER</span>
          <h2>{trilha.subtitulo}</h2>
          <div className="trainer-tabs">
            {niveis.map((item) => (
              <button
                key={item.id}
                onClick={() => trocarNivel(item.id)}
                className={nivel === item.id ? "active" : ""}
              >
                {item.nome}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="trainer-progress">
        <span>
          Desafio {indice + 1} de {desafios.length}
        </span>
        <div>
          <i style={{ width: `${((indice + 1) / desafios.length) * 100}%` }} />
        </div>
      </div>
      <article className="trainer-challenge card">
        <span className="badge-neon mb-4 inline-flex">
          Desafio {niveis.find((item) => item.id === nivel)?.nome}
        </span>
        <h2>{desafio.pergunta}</h2>
        <input
          className="input-field trainer-answer"
          value={resposta}
          onChange={(event) => setResposta(event.target.value)}
          disabled={Boolean(resultado)}
          placeholder="Digite sua resposta"
          onKeyDown={(event) => {
            if (event.key === "Enter") responder();
          }}
        />
        {resultado && (
          <div
            className={`trainer-feedback ${resultado === "certo" ? "feedback-ok" : "feedback-error"}`}
          >
            {resultado === "certo" ? <CheckCircle2 /> : <XCircle />}
            <div>
              <strong>{resultado === "certo" ? "Resposta correta!" : "Ainda não."}</strong>
              <p>
                {resultado === "certo"
                  ? desafio.explicacao
                  : `${desafio.dica} Resposta esperada: ${desafio.resposta}`}
              </p>
            </div>
          </div>
        )}
        <div className="trainer-challenge-actions">
          {!resultado ? (
            <button className="btn-primary" onClick={responder} disabled={!resposta.trim()}>
              Verificar resposta <Sparkles className="h-4 w-4" />
            </button>
          ) : indice + 1 < desafios.length ? (
            <button className="btn-primary" onClick={proximo}>
              Próximo desafio <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button className="btn-secondary" onClick={() => iniciar(trilha.id)}>
              <RotateCcw className="h-4 w-4" /> Repetir trainer
            </button>
          )}
        </div>
      </article>
    </div>
  );
};

export default TrainerHub;
