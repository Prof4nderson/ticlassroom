import { afterEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";

const context = {
  req: {} as never,
  res: {} as never,
  user: null,
};

describe("agent.ask", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("calls Groq from the server and returns the assistant reply", async () => {
    process.env.GROQ_API_KEY = "test-groq-key";
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "Resposta da Groq." } }],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    const result = await appRouter.createCaller(context).agent.ask({
      messages: [{ role: "user", content: "Explique o que é um container." }],
    });

    expect(result).toEqual({ reply: "Resposta da Groq." });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.groq.com/openai/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-groq-key",
        }),
      })
    );

    const request = fetchMock.mock.calls[0]?.[1];
    const body = JSON.parse(String(request?.body)) as {
      model: string;
      messages: Array<{ role: string }>;
    };
    expect(body.model).toBe("qwen/qwen3.8-27b");
    expect(body.messages[0]?.role).toBe("system");
  });

  it("surfaces a controlled gateway error when Groq fails", async () => {
    process.env.GROQ_API_KEY = "test-groq-key";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("offline", { status: 502 })
    );

    await expect(
      appRouter.createCaller(context).agent.ask({
        messages: [{ role: "user", content: "Teste" }],
      })
    ).rejects.toMatchObject({ code: "BAD_GATEWAY" });
  });
});
