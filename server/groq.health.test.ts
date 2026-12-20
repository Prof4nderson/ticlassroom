import { describe, expect, it } from "vitest";

describe("Groq credentials", () => {
  it("accepts the configured API key", async () => {
    const apiKey = process.env.GROQ_API_KEY;
    expect(
      apiKey,
      "GROQ_API_KEY must be configured for this test"
    ).toBeTruthy();

    const response = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
    });

    expect(response.status).toBe(200);
    const payload = (await response.json()) as { data?: unknown[] };
    expect(Array.isArray(payload.data)).toBe(true);
  }, 20_000);
});
