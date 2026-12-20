# Supervisão acadêmica, ciclos e continuidade das avaliações

## Desenho

Manter o stack existente (Spring Boot/JPA/PostgreSQL, React/TypeScript, Axios, JWT, STOMP e UI do Diário). Acrescentar um ciclo acadêmico por turma, com nome (por exemplo, 1º bimestre), datas, estado aberto/fechado, autor e timestamps de fechamento. O ciclo agrupa aulas (frequência), avaliações/notas e trabalhos (entregas); mudanças de registros acadêmicos serão recusadas quando o ciclo associado estiver fechado. Ciclos antigos poderão ser criados para organização; dados existentes sem ciclo continuam consultáveis em uma categoria legada, sem atribuição automática enganosa. Um botão separado no diário fecha o ciclo atual após a avaliação; fechar aula segue significando apenas encerrar aquela aula e consolidar faltas.

O diário da turma oferecerá seleção de ciclo, indicadores agregados de frequência, média e envio/correção de trabalhos, tabela consultável por nome, média e frequência, detalhes por aluno com frequência/notas/entregas no ciclo e trabalhos entregues apresentados também no boletim do aluno. O backend aplicará autorização de escopo professor–turma/aluno em consulta e alterações, bem como limites de ciclo fechado. As notas de trabalho serão mostradas como entregas e pontuações próprias, sem duplicar nota manual automaticamente.

A validade JWT padrão da sessão será de duas horas, configurável por ambiente, e o cliente atualizará token/assinaturas de tempo real quando houver reautenticação válida; falhas por sessão expirada serão exibidas de forma clara, sem tratar autorização negada como sessão. WebRTC continuará exigindo gesto e permissão explícita do navegador. Para cada tentativa de avaliação online, o servidor sorteará e persistirá a ordem das questões por aluno; refresh, reentrada e correção reutilizam a mesma sequência, e respostas/gabaritos continuam vinculados ao ID canônico da questão.

## Estrutura principal

- `backend/.../entity`, `repository`, `service`, `controller`: ciclo, filtros/agregados, detalhe de aluno, integração de trabalho/entrega, autorização e sessão.
- `frontend/src/components/Diario.tsx`: seletor/fechamento de ciclo, indicadores, consulta e perfil individual; boletim do aluno separado por ciclo e trabalhos.
- `frontend/src/services/api.ts`, `contexts/AuthContext.tsx`, `components/ChatRoom.tsx` e `services/websocket.ts`: continuidade de autenticação, upload e renovação/reconexão segura.
- `backend/.../AvaliacaoOnlineService.java` e `TentativaAvaliacaoOnline.java`, `frontend/src/components/AssessmentCenter.tsx`: ordem individual persistida das questões.

## Condições relevantes

Fechamento de ciclo é distinto de fechar aula e não apaga dados. Registros sem ciclo existente permanecem identificados como legados. Só professor responsável/admin administra ciclos e vê detalhes de alunos da turma; aluno vê somente seu boletim. Não criar notas duplicadas a partir das pontuações de entrega. Não tentar iniciar compartilhamento de tela sem ação/permissão do aluno; se a sessão expirar, informar e permitir renovar autenticação, sem deixar o envio aparentar sucesso. Usar migração compatível com `ddl-auto=update`, sem testar escritas na base compartilhada de produção.


# Horário local e controle remoto autorizado (Windows)

## Decisões de implementação

Todas as datas/horas geradas pelo backend usam `America/Sao_Paulo` como fuso padrão, inclusive fora do Compose; o banco também deve criar/interpretar horários com esse fuso. No frontend, timestamps com offset ou `Z` são instantes e são exibidos no fuso `America/Sao_Paulo`; strings `LocalDateTime` sem offset são horários de parede do Rio e devem ser interpretados explicitamente nessa zona, sem depender do navegador. Datas sem hora permanecem datas civis e não são deslocadas por conversão UTC. Entradas `date`/`datetime-local` preservam o valor civil que o professor ou aluno digitou.

O controle remoto real exige uma extensão Chrome e um host nativo Windows Native Messaging, pois o browser não pode injetar teclado/mouse no IntelliJ, VS Code ou no sistema. O host será iniciado pelo Chrome via `stdin/stdout`, sem abrir porta/listener de rede. A tela pode continuar sendo enviada por WebRTC; o canal de dados transporta apenas comandos tipados e limitados. O aluno precisa aceitar primeiro na interface e confirmar localmente no Windows; o professor recebe controle somente depois dessas concessões. Uma indicação sempre visível, lease com expiração, ação de revogação no ícone da bandeja e botões de revogação no aluno e no professor interrompem a sessão. O controle de ponteiro mapeia ao monitor principal inteiro; captura de janela/guia pode ser visualizada, mas não controlada com precisão. Encerrar captura, desconectar ou expirar revoga automaticamente. Não há execução de shell/processos, elevação administrativa ou acesso arbitrário a arquivos.

## Estrutura desta extensão

- `frontend/src/utils/timezone.ts`: interpretação e formatação consistente entre navegadores, distinguindo data civil, `LocalDateTime` e instantes com offset.
- `frontend/src/components/*`: uso do utilitário compartilhado em calendário, formulários, chat, tarefas, avisos, arquivos e painéis.
- `backend/src/main/java/com/devopsclassroom/config` e `controller/ScreenShareController.java`: fuso antes da inicialização do Spring e autorização do ciclo pedir/conceder/revogar no sinalizador.
- `frontend/src/components/ChatRoom.tsx` e `frontend/src/services/websocket.ts`: UX de consentimento, canal WebRTC de dados, estado visível e revogação local antes de sinalizar.
- `windows-control-agent/` e `browser-extension/`: host Windows, extensão Chrome e scripts de instalação/registro Native Messaging para usuário não administrador.
