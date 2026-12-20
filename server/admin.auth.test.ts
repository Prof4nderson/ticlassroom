import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { isAdminAuthenticated } from "./adminAuth";

function createContext(): { ctx: TrpcContext; cookies: Array<{ name: string; value: string; options: Record<string, unknown> }> } {
  const cookies: Array<{ name: string; value: string; options: Record<string, unknown> }> = [];
  const ctx: TrpcContext = {
    user: null,
    adminAuthenticated: false,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      cookie: (name: string, value: string, options: Record<string, unknown>) => cookies.push({ name, value, options }),
      clearCookie: () => undefined,
    } as TrpcContext["res"],
  };
  return { ctx, cookies };
}

describe("admin password session", () => {
  it("issues an httpOnly admin cookie for the configured password", async () => {
    const password = process.env.ADMIN_PASSWORD;
    expect(password).toBeTruthy();
    const { ctx, cookies } = createContext();
    const result = await appRouter.createCaller(ctx).admin.login({ password: password! });
    expect(result).toEqual({ authenticated: true });
    expect(cookies[0]?.name).toBe("labs_admin_session");
    expect(cookies[0]?.options).toMatchObject({ httpOnly: true, secure: true });
  });

  it("uses lax cookies for local HTTP development", async () => {
    const password = process.env.ADMIN_PASSWORD;
    expect(password).toBeTruthy();
    const { ctx, cookies } = createContext();
    ctx.req = { protocol: "http", headers: {} } as TrpcContext["req"];
    await appRouter.createCaller(ctx).admin.login({ password: password! });
    expect(cookies[0]?.options).toMatchObject({ httpOnly: true, secure: false, sameSite: "lax" });
  });

  it("persists the local HTTP session cookie for the admin console", async () => {
    const password = process.env.ADMIN_PASSWORD;
    expect(password).toBeTruthy();
    const { ctx, cookies } = createContext();
    ctx.req = { protocol: "http", headers: {} } as TrpcContext["req"];
    await appRouter.createCaller(ctx).admin.login({ password: password! });
    const issued = cookies[0];
    expect(issued?.value).toBeTruthy();
    expect(isAdminAuthenticated({ protocol: "http", headers: { cookie: `${issued?.name}=${issued?.value}` } } as TrpcContext["req"])).toBe(true);
  });

  it("rejects an invalid password", async () => {
    const { ctx } = createContext();
    await expect(appRouter.createCaller(ctx).admin.login({ password: "definitely-not-valid" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
