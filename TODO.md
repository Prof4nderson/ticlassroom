# Checklist — atualização do projeto

- [x] Mapear a estrutura atual do projeto e identificar o agente de IA.
- [x] Inspecionar o ZIP e localizar os arquivos de `visuallabs`, `games` e `trilhasb` (o ZIP trouxe `VisualLabs` e `Games`; a pasta `trilhasb` não estava presente).
- [x] Confirmar a rota oficial da Groq e preparar o uso de segredo sem expor a chave no frontend.
- [x] Integrar o agente de IA sem alterar efeitos nem o layout existente.
- [x] Adicionar a seção Learning Labs, com um card para cada HTML de `visuallabs`.
- [x] Adicionar a seção HTML Games, com um card para cada jogo de `games`.
- [x] Remover “Acesso dos alunos” e “Admin” do cabeçalho e aumentar a tipografia das opções restantes.
- [x] Adicionar a seção de trilhas customizável e criar a trilha SpringBoot usando os HTMLs da apresentação Spring Boot disponíveis no projeto, já que `trilhasb` não veio no ZIP.
- [x] Validar navegação, links, carregamento dos HTMLs e fluxo do agente de IA.
- [x] Salvar checkpoint final e entregar a versão atualizada.
- [x] Verificar todas as âncoras do cabeçalho/índice e todos os links dos cards de Learning Labs, HTML Games e Trilhas.
- [x] Comparar objetivamente os efeitos e o shell visual original e final, separando as mudanças estruturais permitidas das não alteradas.
- [x] Tornar os scripts `dev`, `build` e `start` compatíveis com PowerShell/Windows sem quebrar Linux/macOS.
- [x] Validar a correção com checagem, testes e build e salvar um checkpoint atualizado.
- [x] Tornar o script de analytics condicional para eliminar os erros de `%VITE_ANALYTICS_ENDPOINT%` no console local.
- [x] Validar, salvar checkpoint e gerar ZIP atualizado com a correção.
