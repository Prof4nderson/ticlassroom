import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const ChatInput = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(4000),
      }),
    )
    .min(1)
    .max(30),
});

const SYSTEM_PROMPT = `Você é o LABS.AGENT, o assistente do Labs Cyber Portal — um portal editorial de tecnologia, front-end, dados e DevOps.
Responda sempre em português do Brasil, em tom direto, curioso e prático.
Ajude a navegar pelo portal (Artigos, Apps, Learning Labs, Acesso dos alunos), sugira trilhas de estudo e explique conceitos técnicos com exemplos curtos.
Seja conciso: no máximo 3 parágrafos curtos ou uma lista de até 5 itens.`;

export const askAgent = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ChatInput.parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("Missing LOVABLE_API_KEY");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
      },
      body: JSON.stringify({
        model: "google/gemini-3.7-flash",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...data.messages],
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      if (response.status === 429) {
        return { error: "Muitas requisições agora. Tente de novo em alguns segundos." };
      }
      if (response.status === 402) {
        return { error: "Os créditos de IA do portal acabaram. Peça ao responsável para recarregar." };
      }
      console.error(`AI gateway failed [${response.status}]: ${body}`);
      return { error: `Falha no agente [${response.status}].` };
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const reply = payload.choices?.[0]?.message?.content?.trim();
    return { reply: reply || "Não consegui gerar uma resposta agora." };
  });
