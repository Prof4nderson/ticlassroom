#!/usr/bin/env bash
set -euo pipefail

OLLAMA_URL="${OLLAMA_URL:-http://127.0.0.1:11436}"
CHAT_MODEL="${OLLAMA_CHAT_MODEL:-phi3:latest}"
EMBED_MODEL="${OLLAMA_EMBED_MODEL:-nomic-embed-text}"

wait_for_ollama() {
  echo "Aguardando Ollama em ${OLLAMA_URL}..."
  for attempt in $(seq 1 60); do
    if curl -fsS "${OLLAMA_URL}/api/tags" >/dev/null; then
      return 0
    fi
    sleep 2
  done
  echo "Ollama não ficou disponível a tempo." >&2
  exit 1
}

wait_for_ollama

echo "Garantindo modelo de chat: ${CHAT_MODEL}"
curl -fsS "${OLLAMA_URL}/api/pull" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"${CHAT_MODEL}\",\"stream\":false}" >/dev/null

echo "Carregando ${CHAT_MODEL} na memória"
curl -fsS "${OLLAMA_URL}/api/generate" \
  -H "Content-Type: application/json" \
  -d "{\"model\":\"${CHAT_MODEL}\",\"prompt\":\"\",\"keep_alive\":-1}" >/dev/null

echo "Garantindo modelo de embeddings: ${EMBED_MODEL}"
curl -fsS "${OLLAMA_URL}/api/pull" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"${EMBED_MODEL}\",\"stream\":false}" >/dev/null

echo "Carregando ${EMBED_MODEL} na memória"
curl -fsS "${OLLAMA_URL}/api/embed" \
  -H "Content-Type: application/json" \
  -d "{\"model\":\"${EMBED_MODEL}\",\"input\":\"TI Classroom warmup\",\"keep_alive\":-1}" >/dev/null

echo "Modelos carregados:"
curl -fsS "${OLLAMA_URL}/api/ps"
echo
