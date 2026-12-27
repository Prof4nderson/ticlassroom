# DevOps Classroom

Sistema de gerenciamento de aulas de DevOps com chat coletivo em tempo real, controle de presença e assistente de IA (Coder).

## Tecnologias Utilizadas

### Backend
- Java 17
- Spring Boot 3.2.5
- Spring Data JPA
- Spring Security (JWT)
- Spring WebSocket (STOMP over SockJS)
- LangChain4J (Integração com Ollama)
- PostgreSQL 16 com pgvector

### Frontend
- React 18
- TypeScript
- Vite
- TailwindCSS
- STOMP.js / SockJS
- Axios

## Funcionalidades

1. **Autenticação e Cadastro**: Registro de alunos e professores com dados completos (login, senha, nome, email, telefone, instituição, bio).
   - Novos alunos recebem um PIN por e-mail via Resend e só conseguem entrar após ativar a conta.
   - A recuperação de senha usa PIN de uso único, com expiração configurável.
2. **Gerenciamento de Cursos e Aulas**: Criação de cursos e agendamento de aulas.
3. **Controle de Presença em Tempo Real**: Ao entrar na sala da aula, o aluno registra presença automaticamente. A lista de presentes é atualizada em tempo real na sidebar.
4. **Chat Coletivo**:
   - Envio de mensagens de texto.
   - Envio de imagens e capturas de tela.
   - Compartilhamento de código com suporte a syntax highlighting (Bash, Dockerfile, YAML, Python, Java, Terraform, etc).
5. **Sistema de Quiz**: Professores podem criar quizzes durante a aula. Os alunos recebem em tempo real e respondem.
6. **Assistente de IA "Coder"**: Ao digitar `@Coder` no chat seguido de uma pergunta, o sistema envia a pergunta para o modelo LLM local (Ollama) via LangChain4J e exibe a resposta no chat.

7. **Blog persistente**: artigos e postagens são armazenados no PostgreSQL e ficam disponíveis após trocar de navegador ou equipamento. O catálogo inicial de `frontend/public/artigos.json` é importado de forma idempotente pelo backend a partir de `backend/src/main/resources/artigos.json`; artigos existentes do professor não são apagados nem duplicados.

### API do blog

Todos os endpoints abaixo exigem o JWT já usado pela aplicação. `ALUNO` pode consultar o conteúdo publicado; `PROFESSOR` e `ADMIN` podem consultar a visão de gestão (`?todos=true`) e criar, editar ou remover.

```text
GET    /api/blog/artigos                 artigos publicados
GET    /api/blog/artigos?todos=true      visão de gestão
POST   /api/blog/artigos                 criar artigo
PUT    /api/blog/artigos/{codigo}        editar artigo
DELETE /api/blog/artigos/{codigo}        remoção lógica (publicado=false)
GET    /api/blog/postagens               postagens publicadas
GET    /api/blog/postagens?todos=true    visão de gestão
POST   /api/blog/postagens               publicar postagem
PUT    /api/blog/postagens/{id}          editar postagem
DELETE /api/blog/postagens/{id}          remoção lógica (publicada=false)
```

Os campos obrigatórios são `titulo`, `resumo`, `categoria` e `conteudo` para artigos, e `titulo` e `texto` para postagens. O autor e os timestamps são definidos no servidor. O schema é atualizado pelo JPA conforme `SPRING_JPA_HIBERNATE_DDL_AUTO` (padrão `update`); antes de atualizar produção, faça backup do volume PostgreSQL `postgres_data`.

## Pré-requisitos

- Java 17+
- Maven 3.8+
- Node.js 18+
- PostgreSQL 16+ com a extensão pgvector
- Ollama rodando localmente na porta 11434 com o modelo `llama3` baixado.

## Como Rodar

### E-mail transacional (Resend)

Configure o segredo somente no ambiente do backend, nunca no código ou no frontend:

```bash
export RESEND_API_KEY="sua_chave_re_..."
export RESEND_FROM="TI Classroom <seu-remetente@seudominio.com>"
```

O remetente precisa estar autorizado no Resend. Em Docker Compose, as variáveis são repassadas automaticamente ao backend. O PIN expira em 15 minutos por padrão; altere com `EMAIL_PIN_TTL_MINUTES`.

### 1. Backend

Navegue até a pasta do backend:
```bash
cd devops-classroom/backend
```

Para rodar com o banco PostgreSQL do Compose de desenvolvimento, inicie primeiro os serviços de apoio:
```bash
docker compose -f docker-compose.dev.yml up -d postgres ollama
```

Depois, execute o backend com o profile `dev`:
```bash
cd devops-classroom/backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

O backend rodará na porta `8080`.

### 2. Ollama (IA)

Certifique-se de que o Ollama está rodando localmente e o modelo está baixado:
```bash
ollama run llama3
```
A aplicação usará o endpoint padrão `http://localhost:11434` via LangChain4J.

### 3. Frontend

Navegue até a pasta do frontend:
```bash
cd devops-classroom/frontend
```

Instale as dependências:
```bash
npm install
# ou
yarn install
```

Inicie o servidor de desenvolvimento:
```bash
npm run dev
```

O frontend rodará na porta `5173` e proxyará as requisições `/api` e `/ws` para o backend na porta `8080`.

## Estrutura do Projeto

```
devops-classroom/
├── backend/
│   ├── src/main/java/com/devopsclassroom/
│   │   ├── ai/          (Integração com LangChain4J/Ollama)
│   │   ├── config/      (Segurança, JWT, WebSocket, LangChain4J)
│   │   ├── controller/  (REST Controllers)
│   │   ├── dto/         (Data Transfer Objects)
│   │   ├── entity/      (Entidades JPA)
│   │   ├── repository/  (Repositórios JPA)
│   │   ├── service/     (Lógica de negócio)
│   │   └── websocket/   (Handler STOMP)
│   └── src/main/resources/
└── frontend/
    ├── src/
    │   ├── components/  (LoginForm, RegisterForm, ChatRoom)
    │   ├── contexts/    (AuthContext)
    │   ├── pages/
    │   ├── services/    (API e WebSocket)
    │   └── types/
    └── public/
```

## Conversão de documentos e compartilhamento de tela

### Conversão para PDF antes do RAG/correção

Uploads PDF são usados diretamente. Arquivos `.doc`, `.docx`, `.docm`, `.odt`, `.ott`, `.rtf`, `.xls`, `.xlsx`, `.xlsm`, `.ods`, `.csv`, `.ppt`, `.pptx`, `.pptm`, `.odp`, `.txt`, `.html` e `.htm` são convertidos para PDF pelo LibreOffice headless antes da extração/indexação. O arquivo original continua no chat; a conversão temporária é removida ao final. O limite da conversão é 25 MB e 45 segundos.

Em Docker, a imagem do backend instala Writer, Calc e Impress. Para execução local, instale o LibreOffice e deixe `soffice` no `PATH` ou configure `DOCUMENT_CONVERSION_COMMAND`.

### Relay TURN do compartilhamento WebRTC

A sinalização STOMP informa que o aluno começou/parou de compartilhar, mas não carrega os pixels da tela. Para atravessar NAT/firewalls, configure um servidor TURN acessível pelos navegadores (por exemplo, coturn com `use-auth-secret` e `static-auth-secret`). O backend gera credenciais TURN HMAC temporárias apenas para usuários autorizados na aula.

Configure no ambiente do backend/Compose, usando o mesmo segredo configurado no coturn:

```dotenv
SCREENSHARE_TURN_URLS=turn:turn.seudominio.com:3478?transport=udp,turn:turn.seudominio.com:3478?transport=tcp
SCREENSHARE_TURN_SHARED_SECRET=segredo-estatico-compartilhado-com-coturn
SCREENSHARE_TURN_CREDENTIAL_TTL_SECONDS=3600
```

Abra no firewall o listener TURN (UDP/TCP 3478) e a faixa UDP de relay definida no coturn; ajuste o IP público/`external-ip` do servidor se estiver atrás de NAT. Sem TURN, o sistema mantém STUN e tenta conexão direta, que pode não funcionar em redes corporativas, CGNAT ou firewalls restritivos. Use compartilhamento em navegador desktop com HTTPS.


## Avaliações online

No chat da aula, o botão **Avaliações** abre o ambiente de preparação e realização. O professor adiciona questões abertas ou de múltipla escolha, configura opções e pontos, e a avaliação permanece em preparação até clicar em **Iniciar avaliação**. O início gera notificações para os alunos; o painel atualiza a lista de tentativas, o tempo decorrido e a quantidade de respostas confirmadas.

O aluno confirma cada resposta individualmente (a confirmação bloqueia alterações), pode solicitar uma dica que não informa diretamente a resposta e só pode entregar quando todas as questões estiverem confirmadas. Depois da correção, o feedback e a pontuação ficam disponíveis para revisão; a nota é lançada no diário quando o aluno confirma o resultado com a senha da conta e a aula está vinculada a uma turma. Se a aula não tiver turma, a pontuação continua persistida na tentativa e a interface informa que não houve lançamento no boletim. A correção de questões abertas e a ferramenta de dicas dependem de `GROQ_API_KEY` no ambiente do backend. Questões de múltipla escolha são corrigidas pelo gabarito salvo.

Para atualizar a instalação Docker após receber o código:
```bash
docker compose build backend frontend
docker compose up -d backend frontend
```
O Compose usa `SPRING_JPA_HIBERNATE_DDL_AUTO=update` para criar/atualizar as novas tabelas da avaliação na inicialização do backend.

## Supervisão acadêmica e ciclos letivos

No **Diário de classe**, professores responsáveis podem criar ciclos (por exemplo, bimestres), selecionar um ciclo ou consultar todos/itens legados sem ciclo, pesquisar alunos e ordenar o consolidado por nome, média ou frequência. O painel da turma consolida frequência, média e entregas; o perfil individual reúne presença por aula, notas e entregas/feedback. O boletim do aluno também mostra os registros e trabalhos agrupados por ciclo. O PDF do diário pode ser exportado para o ciclo selecionado e lista as entregas recebidas.

Use **Fechar ciclo** para encerrar o período; é separado de **Finalizar aula**. O fechamento preserva os dados e impede alterações futuras em chamadas, notas, aulas e trabalhos vinculados ao ciclo. Aulas, trabalhos e notas novas são associados ao ciclo aberto conforme a aula, prazo ou ciclo escolhido; dados anteriores sem correspondência permanecem em “Sem ciclo”. A pontuação de um trabalho aparece como entrega/nota do trabalho, não é duplicada automaticamente como uma avaliação do diário.

A sessão JWT expira após duas horas sem atividade. Enquanto houver uso, o cliente renova o token antes do vencimento e reconecta o WebSocket. Para compor esse período no Docker, configure no `.env` do servidor:

```dotenv
JWT_EXPIRATION=7200000
```

`7200000` equivale a 2 horas (milissegundos); o mesmo valor é o padrão no backend e no `docker-compose.yml`. Após atualizar os arquivos:

```bash
docker compose build backend frontend
docker compose up -d backend frontend
```

As tabelas/colunas de ciclos e as novas relações são adicionadas pelo `SPRING_JPA_HIBERNATE_DDL_AUTO=update`; faça backup do PostgreSQL antes de atualizar uma instalação em produção.

## Fuso horário local — Rio de Janeiro

O padrão do backend, da serialização JSON e do PostgreSQL é `America/Sao_Paulo`. Configure `APP_TIME_ZONE=America/Sao_Paulo` no `.env` do servidor. As telas convertem timestamps com offset para esse fuso e interpretam valores `LocalDateTime` sem offset como horário civil do Rio, mesmo se o navegador do usuário estiver em outro fuso. Datas sem horário e os campos `date`/`datetime-local` continuam representando o dia e a hora civil digitados, sem deslocamento UTC.

Após alterar o Compose, recrie backend e banco para aplicar a zona no processo PostgreSQL. Nenhum dado histórico é convertido automaticamente: se o backend anterior gravava `LocalDateTime` como horário de parede UTC, revise e planeje uma migração explícita após backup; não aplique deslocamento às cegas, pois registros já gravados como hora local seriam alterados incorretamente.

```dotenv
APP_TIME_ZONE=America/Sao_Paulo
```

```bash
docker compose build backend frontend
docker compose up -d --force-recreate postgres backend frontend
```

## Controle remoto consentido — Windows

O compartilhamento de tela continua funcionando sem controle remoto. O controle do Windows exige **extensão Chrome e agente nativo instalados no computador do aluno**; uma página web sozinha não pode enviar eventos de mouse/teclado ao IntelliJ, VS Code ou sistema operacional. O ZIP contém fontes e scripts, não um `.exe` pré-compilado/assinado.

No PC Windows do aluno, mantenha uma cópia da pasta `browser-extension/` em caminho fixo, abra `chrome://extensions`, ative o modo de desenvolvedor e carregue a extensão sem compactação. Copie o ID mostrado e, com o **.NET 8 SDK** instalado, execute no PowerShell, na pasta `windows-control-agent/`:

```powershell
.\scripts\build.ps1
.\scripts\install.ps1 -ExtensionId 'ID_DE_32_LETRAS_A_P'
```

O instalador grava o Native Messaging host em `HKCU` e não exige administrador. Recarregue a extensão/Chrome e entre na aula pelo domínio configurado no manifesto. O aluno inicia o compartilhamento; o professor responsável solicita o controle; o aluno precisa permitir na interface e confirmar novamente no diálogo nativo do Windows. A sessão dura até 5 minutos e pode ser revogada pelo aluno na página ou no ícone da bandeja, pelo professor, ou automaticamente ao parar o compartilhamento, sair/desconectar ou expirar. Pedidos aguardam no máximo 60 segundos.

O agente controla somente mouse e um conjunto restrito de teclas por `SendInput`; não aceita shell/comandos, processos, arquivos, clipboard ou elevação. O nome exibido no diálogo vem do app e não é uma identidade criptograficamente autenticada; o aluno deve verificar a identidade do professor por outro canal antes de aprovar. Para mapear coordenadas com precisão, o aluno deve compartilhar o **monitor principal inteiro**; guia/janela pode ser visualizada, mas não é elegível ao controle. Em PC com vários monitores, o host mapeia para o monitor principal.

Detalhes de instalação, protocolo e remoção: [`browser-extension/README.md`](browser-extension/README.md) e [`windows-control-agent/README.md`](windows-control-agent/README.md). Para remover o host por usuário, execute `windows-control-agent/scripts/uninstall.ps1` e remova a extensão em `chrome://extensions`.

## Meus arquivos e revisão de código

A seção **Meus arquivos** permite que qualquer usuário autenticado envie, liste, baixe e exclua os próprios arquivos. São aceitos todos os formatos, incluindo ZIP, até 50 MB por arquivo. O conteúdo pessoal é separado por conta, armazenado fora da rota pública de anexos do chat e disponibilizado para download como anexo; o servidor não descompacta nem executa arquivos enviados. No Compose, o volume nomeado `user_files_data` preserva os arquivos sob `/app/user-files` quando o container é recriado. Para outro ambiente, configure `FILES_STORAGE_DIRECTORY` para um diretório persistente e restrito ao backend. O backend aceita um arquivo de até 50 MB e reserva até 51 MB para o corpo multipart; o Nginx interno e o arquivo de exemplo externo usam `client_max_body_size 51m`. Ao instalar a configuração externa, valide e recarregue o Nginx (`sudo nginx -t && sudo systemctl reload nginx`).

A revisão automática de anexos enviados ao chat usa **Groq** para gerar feedback, mantendo a recuperação dos documentos do exercício no RAG. Para uploads de alunos, a análise só começa depois da confirmação explícita; solicitar novamente a correção de um anexo também pede confirmação. O fluxo exige `GROQ_API_KEY` configurada no backend/`.env`. A correção no chat tem limite de entrada de 10 MB; PDFs com texto, arquivos de texto/código e documentos Office compatíveis podem ser analisados após extração/conversão; ZIPs são lidos somente em memória e apenas arquivos-fonte textuais permitidos são considerados (até 80 entradas, 512 KiB por fonte e 8 MiB no total de conteúdo-fonte extraído), sujeitos a limites contra bombas de descompressão. Arquivos binários, imagens sem texto/OCR e executáveis não são analisados; nenhum código é executado. Sem evidência suficiente no RAG, o sistema informa que não pode corrigir com precisão e não inventa uma nota.

No chat, o agente `@Groq` recebe a pergunta e os trechos recuperados do RAG. Ele não carrega a lista de usuários nem envia o histórico completo das conversas ao provedor. Perguntas gerais de programação e Spring Boot podem ser respondidas pelo conhecimento do modelo; dúvidas específicas sobre materiais da plataforma devem ser apoiadas pelo RAG.

Para evitar requisições que excedam o limite de tokens por minuto (TPM), o backend limita o contexto RAG do chat a 6.000 caracteres, a pergunta a 6.000 caracteres e a saída padrão a 1.024 tokens. O limite de saída é configurável por `GROQ_MAX_COMPLETION_TOKENS` (o backend aceita valores de 256 a 2.048). Se ainda houver HTTP 413 por TPM, outras chamadas da mesma organização podem estar consumindo a cota; aguarde a renovação da janela ou confira o tier/limite da conta.

O segredo é disponibilizado ao serviço pelo Compose. Configure os valores localmente, sem publicar ou versionar a chave. `openai/gpt-oss-120b` é o modelo padrão atual: a Groq encerrou o suporte a `llama-3.3-70b-versatile` em 16/08/2026 e recomenda esse substituto para uso de produção ([depreciações](https://console.groq.com/docs/deprecations), [modelos ativos](https://console.groq.com/docs/models)). Se houver uma linha antiga `GROQ_MODEL=...` no `.env`, substitua-a; como proteção de transição, o backend também remapeia automaticamente esse ID específico descontinuado para o modelo novo:

```dotenv
GROQ_API_KEY=<sua-chave-Groq>
GROQ_MODEL=openai/gpt-oss-120b
GROQ_MAX_COMPLETION_TOKENS=1024
```

Se a chamada falhar, o chat agora distingue credencial recusada (HTTP 401), falta de permissão (403), modelo/endpoint inexistente (404), parâmetros rejeitados (400/422), limite atingido (429), erro temporário da Groq e falha de conectividade. A resposta e os logs não registram a chave. Para verificar no VPS o que o container recebeu sem mostrar a chave, execute:

```bash
docker compose exec backend sh -lc 'test -n "$GROQ_API_KEY" && echo "GROQ_API_KEY: configurada" || echo "GROQ_API_KEY: ausente"; printf "GROQ_MODEL: %s\n" "$GROQ_MODEL"'
docker compose logs --tail=150 backend | grep -E 'Falha na API Groq|Falha de rede/timeout|Configuração inválida da integração Groq'
```

Depois de atualizar os arquivos do projeto no VPS, force a recriação do backend para garantir que o processo receba o novo ambiente:

```bash
docker compose build backend
docker compose up -d --force-recreate backend
```

Snippets enviados pelo editor ou em blocos Markdown recebem detecção local da linguagem e são exibidos como blocos de código. A ação **Avaliar e corrigir com Groq** envia o snippet ao modelo e publica a revisão no chat da aula. A avaliação é semântica: o sistema não compila, executa nem testa o código e não deve ser tratada como nota oficial. A chamada usa o mesmo modelo, endpoint e `GROQ_API_KEY` da configuração Groq existente.

A atualização Docker continua sendo:

```bash
docker compose build backend frontend
docker compose up -d backend frontend
```

A atualização cria a tabela de metadados de arquivos pessoais automaticamente com `SPRING_JPA_HIBERNATE_DDL_AUTO=update`. O volume `user_files_data` não deve ser removido durante limpeza de containers/volumes se os usuários precisarem manter os arquivos.


## Arquitetura oficial e operação no VPS

A aplicação de produção é composta por `backend/` (Spring Boot 3.2.5 + Java 17), `frontend/` (React/Vite) e PostgreSQL/pgvector/Ollama definidos no `docker-compose.yml`. O antigo runtime TypeScript/tRPC da raiz foi removido da entrega porque não era referenciado pelo Compose nem pelas rotas consumidas pelo frontend.

O fluxo de IA agora usa um executor dedicado com concorrência 1, adequado ao VPS de 4 vCPU/16 GB e ao `OLLAMA_NUM_PARALLEL=1`. O Groq não faz retry cego: respostas HTTP 429, TPM e 413 abrem um circuito por 60–120 segundos, respeitando `Retry-After` quando fornecido. Durante o cooldown, ou quando a pergunta excede `GROQ_MAX_PROMPT_TOKENS`, a solicitação é roteada para o Ollama local.

O perfil padrão do `phi3:latest` é curto e previsível: `OLLAMA_NUM_CTX=1280`, `OLLAMA_MAX_TOKENS=140` e `OLLAMA_TEMPERATURE=0.3`. O RAG fica limitado a três resultados e o contexto/prompt é podado antes da chamada. Há cache exato em memória, com TTL configurável, cuja chave inclui perfil, modelo, hash do prompt e `RAG_VERSION`; ao reindexar documentos, incremente `RAG_VERSION` para invalidar respostas antigas. O cache é local ao processo: para múltiplas réplicas, substitua-o por Redis/PostgreSQL compartilhado.

O chat já responde `202 Accepted` e publica o resultado no WebSocket, sem manter a requisição HTTP aberta. Blog, correções e resumos devem usar o mesmo executor/fila assíncrona; quando o worker estiver ocupado, a entrega permanece em processamento em vez de disparar chamadas concorrentes ao Ollama.

Para atualizar o VPS, faça backup de `postgres_data`, revise o `.env`, e execute:

```bash
docker compose build backend frontend
docker compose up -d --force-recreate backend frontend
```

A validação Java alcançou a fase de compilação dos arquivos alterados; a execução integral do Maven neste sandbox foi interrompida por um crash nativo do Lombok/JDK durante o processamento de outras entidades. Valide no VPS com JDK 17 e `mvn clean verify` antes de substituir o container em produção.
