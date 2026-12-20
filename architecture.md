# Arquitetura e direção visual — DevPath

## Direção visual

**Movimento:** dark editorial de produto developer, com superfícies profundas, tipografia de alto contraste e acentos de terminal luminoso.

**Princípios:** clareza antes do efeito; progresso sempre visível; conteúdo em módulos escaneáveis; personalidade técnica sem ruído visual.

**Filosofia de cor:** o fundo azul-marinho quase preto cria concentração; violeta sinaliza raciocínio e arquitetura; verde-lima marca ações e progresso; azul elétrico identifica frontend e links. A paleta deve parecer uma ferramenta de estudo, não um painel de ficção científica.

**Paradigma de layout:** composição assimétrica em trilho central, com hero dividido entre narrativa e agente; seções em blocos largos intercalados com faixas de contexto e uma coluna de progresso que acompanha a jornada.

**Elementos assinatura:** marcador “DEVPATH / 01”; linhas de conexão pontilhadas nos módulos; cards com borda de progresso e microgradientes de linguagem de código.

**Interação:** cada clique deve responder com mudança visível de estado. Filtros e categorias atualizam o catálogo sem navegação brusca; hover revela direção; CTA sempre aponta para o próximo passo.

**Animação:** entrada escalonada curta, brilho respirando no status online, barras de progresso com easing e hover com elevação mínima. Respeitar `prefers-reduced-motion`.

**Tipografia:** Space Grotesk para títulos e Inter para leitura, com JetBrains Mono apenas em labels técnicos, números e tags.

**Essência da marca:** o mapa prático para sair do zero e construir produtos Java completos. Personalidade: direto, encorajador, criterioso.

**Voz:** headlines afirmam o resultado (“Construa backends que sustentam produto.”); CTAs orientam o próximo movimento (“Continuar do ponto onde parei”). Evitar jargão vazio e promessas genéricas.

**Wordmark:** “DEVPATH” em caixa alta com o P desenhado como um cursor de terminal e um ponto-luz no eixo de progresso.

**Cor proprietária:** verde-lima `#C8F169`, usado apenas para avanço, ação primária e sinais de conclusão.

## Arquitetura técnica

A aplicação permanece em Vite + React + Wouter, com o agente consumindo a mutação tRPC existente. A Home usa os dados existentes de `portal.json` para projetos e downloads e `labCatalog.ts` para a trilha Spring Boot. A nova camada visual fica centralizada em `client/src/pages/Home.tsx`, `client/src/components/LabsAgent.tsx` e `client/src/index.css`, preservando rotas, laboratórios e área administrativa.
