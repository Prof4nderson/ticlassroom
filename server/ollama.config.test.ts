import { describe, expect, it } from "vitest";

describe("ollama configuration", () => {
  it("reaches the configured Ollama tags endpoint with server-side credentials", async () => {
    const baseUrl = process.env.OLLAMA_BASE_URL?.replace(/\/+$/, "");
    expect(baseUrl, "OLLAMA_BASE_URL must be configured").toBeTruthy();

    const headers: Record<string, string> = {};
    if (process.env.OLLAMA_API_KEY) {
      headers.Authorization = `Bearer ${process.env.OLLAMA_API_KEY}`;
    }

    const response = await fetch(`${baseUrl}/api/tags`, { headers });
    expect(response.ok, `Ollama health check failed with ${response.status}`).toBe(true);
    const payload = (await response.json()) as { models?: unknown[] };
    expect(payload).toHaveProperty("models");
  }, 15_000);
});
