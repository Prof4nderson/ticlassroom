# TI Classroom — projeto original mantido (Spring Boot + Vite)

Estrutura original preservada: backend Spring Boot (`backend/`, sem nenhuma alteração),
frontend Vite (`frontend/`, servido via Nginx com proxy `/api` e `/ws` para o Spring Boot),
PostgreSQL e Ollama via `docker-compose.yml`.

## O que mudou (somente frontend)
1. **Modo escuro reconstruído com fundo preto** — novo tema `escuro` em
   `frontend/src/index.css` (`[data-theme='escuro']`): `--bg-0: #000000`,
   `--bg-1: #050505`, `--bg-solid: #000000`, textos claros e acentos
   verde `#2fae6e` / laranja `#ef9a2b`. O tema `atual` foi renomeado no painel
   para **Claro** (ele já era claro no CSS; o rótulo "Escuro" estava errado).
2. **Cor de fundo personalizável** nas configurações de UX (botão UX):
   campo `corFundo` no `UxContext` com seletor de cor, campo hex e tons sugeridos
   (Preto `#000000` primeiro). Salva em `localStorage` e reaplica sem flash.
3. Botão **UX** em todas as telas (movido para a raiz do `App.tsx`).
4. Correção de contraste do painel "Cursos Disponíveis" no tema claro.

Arquivos alterados (6): `frontend/index.html`, `frontend/src/App.tsx`,
`frontend/src/components/UxBadge.tsx`, `frontend/src/components/ThemeSwitcher.tsx`,
`frontend/src/contexts/UxContext.tsx`, `frontend/src/index.css`.
Nenhum arquivo do backend foi alterado.

## Como rodar (original)
```bash
docker compose up -d --build   # postgres + ollama + backend Spring Boot + frontend Vite/Nginx
# ou só o frontend:  cd frontend && npm ci && npm run dev
```
Build validado: `cd frontend && npm run build` (tsc + vite) sem erros.
