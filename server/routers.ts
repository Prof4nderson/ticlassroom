import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import {
  clearAdminSession,
  createAdminSession,
  isAdminAuthenticated,
  verifyAdminPassword,
} from "./adminAuth";
import { updateUserProfile } from "./db";

const ChatInput = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(4000),
      })
    )
    .min(1)
    .max(30),
});

const SYSTEM_PROMPT = `Você é o LABS.AGENT, o assistente do Labs Cyber Portal — um portal editorial de tecnologia, front-end, dados e DevOps.
Responda sempre em português do Brasil, em tom direto, curioso e prático.
Ajude a navegar pelo portal, sugira trilhas de estudo e explique conceitos técnicos com exemplos curtos.
Conheça as seções Artigos, Apps, Learning Labs, HTML Games, Trilhas customizáveis e Downloads.
Seja conciso: no máximo 3 parágrafos curtos ou uma lista de até 5 itens.`;

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_DEFAULT_MODEL = "qwen/qwen3.8-27b";

const ProfileInput = z.object({
  name: z.string().trim().min(2).max(120),
  avatarUrl: z.string().max(2_500_000).nullable().optional(),
  bio: z.string().trim().max(280).nullable().optional(),
  cpf: z.string().trim().max(14).nullable().optional(),
  phone: z.string().trim().max(32).nullable().optional(),
  cep: z.string().trim().max(9).nullable().optional(),
  addressStreet: z.string().trim().max(160).nullable().optional(),
  addressNumber: z.string().trim().max(24).nullable().optional(),
  addressComplement: z.string().trim().max(120).nullable().optional(),
  addressNeighborhood: z.string().trim().max(120).nullable().optional(),
  addressCity: z.string().trim().max(120).nullable().optional(),
  addressState: z.string().trim().max(2).nullable().optional(),
});

type GroqResponse = {
  choices?: Array<{ message?: { content?: string } }>;
};

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) => ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(COOKIE_NAME, {
        ...getSessionCookieOptions(ctx.req),
        maxAge: -1,
      });
      return { success: true } as const;
    }),
  }),
  profile: router({
    me: publicProcedure.query(({ ctx }) => ctx.user),
    update: publicProcedure
      .input(ProfileInput)
      .mutation(async ({ ctx, input }) => {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Faça login para editar seus dados.",
          });
        }
        const updated = await updateUserProfile(ctx.user.openId, input);
        if (!updated) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Perfil não encontrado.",
          });
        }
        return updated;
      }),
  }),
  admin: router({
    status: publicProcedure.query(({ ctx }) => ({
      authenticated: isAdminAuthenticated(ctx.req),
    })),
    login: publicProcedure
      .input(z.object({ password: z.string().min(1) }))
      .mutation(({ ctx, input }) => {
        if (!verifyAdminPassword(input.password)) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Senha administrativa inválida.",
          });
        }
        createAdminSession(ctx.req, ctx.res);
        return { authenticated: true } as const;
      }),
    logout: publicProcedure.mutation(({ ctx }) => {
      clearAdminSession(ctx.req, ctx.res);
      return { authenticated: false } as const;
    }),
  }),
  agent: router({
    ask: publicProcedure.input(ChatInput).mutation(async ({ input }) => {
      const apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "A chave da Groq não está configurada no servidor.",
        });
      }

      const model = process.env.GROQ_MODEL || GROQ_DEFAULT_MODEL;
      const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.35,
          max_tokens: 700,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...input.messages,
          ],
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        console.error(
          `[Groq] request failed [${response.status}] ${body.slice(0, 500)}`
        );
        if (response.status === 429) {
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message:
              "Muitas requisições agora. Tente novamente em alguns segundos.",
          });
        }
        if (response.status === 401 || response.status === 403) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "A chave da Groq foi recusada pelo provedor.",
          });
        }
        throw new TRPCError({
          code: "BAD_GATEWAY",
          message: "O agente não respondeu ao sinal.",
        });
      }

      const payload = (await response.json()) as GroqResponse;
      const reply = payload.choices?.[0]?.message?.content?.trim();
      return { reply: reply || "O agente não retornou conteúdo." };
    }),
  }),
});

export type AppRouter = typeof appRouter;
