import { createServerFn } from "@tanstack/react-start";

/**
 * Verificação da senha de administração.
 * A senha vive apenas no servidor, no arquivo .env (ADMIN_PASSWORD).
 * Não há cookie de sessão — evita o erro de cookie/sessão em dev (http no Windows)
 * e mantém a comparação da senha sempre no servidor (Linux em produção).
 */
export const unlockAdmin = createServerFn({ method: "POST" })
  .inputValidator((data: { password: string }) => ({ password: String(data?.password ?? "") }))
  .handler(async ({ data }) => {
    const { passwordMatches } = await import("@/lib/gate.server");
    const expected = process.env["ADMIN_PASSWORD"];
    if (!expected) return { ok: false as const, reason: "config" as const };
    if (!data.password || !passwordMatches(data.password, expected)) {
      return { ok: false as const, reason: "credenciais" as const };
    }
    return { ok: true as const };
  });

export const getPortal = createServerFn({ method: "GET" }).handler(async () => {
  const { getPortalData } = await import("@/lib/gate.server");
  return { portal: getPortalData() };
});
