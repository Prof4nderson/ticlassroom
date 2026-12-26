# TI Classroom — modo escuro preto/verde/laranja (corrigido)

Projeto original mantido: Spring Boot (`backend/`) + Vite (`frontend/`, Nginx).
Não foi substituído por outro frontend. Os apps extras da raiz (`src/`) e `client/`
também receberam o mesmo tema escuro para não vazarem claro.

## Causa do erro "escuro claro" (encontrada e corrigida)
No `frontend/src/index.css` havia DOIS blocos `:root`: o base escuro (linha 18)
e um posterior claro verde/laranja (linha 1387, `:root, [data-theme='atual']`).
Como `:root` é o `<html>`, o bloco claro posterior vencia na cascata e, sem
`data-theme` (ou com preferência antiga), o app pintava claro.

Correções:
1. `frontend/src/index.css`
   - Bloco claro isolado em `[data-theme='atual']` (sem `:root`).
   - Reforço no fim do arquivo: `html[data-theme='escuro']` com
     `--bg-0/#bg-solid/body: #000000`, verde `#2fae6e`, laranja `#ef9a2b`.
2. Migração de preferência antiga (`dark` -> `escuro`, `light` -> `atual`) em
   `UxContext.tsx`, `ThemeSwitcher.tsx` e no script pré-pintura do `index.html`.
   Quem já salvou "escuro" continua no escuro preto; quem tinha o claro
   rotulado de escuro antigo não trava mais.
3. `src/styles.css` + `src/routes/index.tsx` (app da raiz): novo tema
   `escuro` preto/verde/laranja + botão E; padrão migrado para `escuro`.
4. `client/src/contexts/ThemeContext.tsx` + `client/src/index.css`:
   padrão `dark`, `data-theme="escuro"`, paleta preta/verde/laranja.

## Cor de fundo nas configurações de UX (mantida)
Botão UX em todas as telas: seletor de cor, campo hex e swatches
(Preto `#000000` primeiro). Salva em `localStorage` (`devops-classroom-ux`)
e reaplica sem flash. Tema escuro padrão: fundo `#000000`, topo `#050505`.

## Java / Spring Boot / agentes de IA (consertado)
- `LangChain4JConfig`: modelo Ollama alinhado para `phi3:latest`
  (antes `llama3.2` no Java vs `phi3:latest` no YAML/compose);
  PGVector sem senha hardcoded (usa `SPRING_DATASOURCE_*` do ambiente).
- `AIAgentService` (@Coder/Ollama+RAG): exceção agora é logada
  (`@Coder indisponível ...`) em vez de engolida em silêncio.
- Groq (`GroqAgentService`, `openai/gpt-oss-120b`) e demais services intactos.

## Validação executada
- `cd frontend && npm ci && npm run build` — OK (tsc + Vite).
- Playwright/Chromium: clicar Escuro -> `data-theme=escuro`,
  `--bg-0=#000000`, `body=rgb(0,0,0)`; reload persiste;
  legado `dark` -> escuro preto; swatch Preto persiste `#000000`.
- Backend: diff vs original mostra só os 2 arquivos de IA acima.
  (Sem Docker/Maven neste ambiente: `mvn package` roda no build Docker.)

## Como rodar (original)
```bash
docker compose up -d --build
# postgres + ollama + backend Spring Boot (8091->8080) + frontend Vite/Nginx (3035)
```
