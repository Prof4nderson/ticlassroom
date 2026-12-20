import { createFileRoute, useRouter, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowLeft, LockKeyhole, Loader2 } from "lucide-react";

import { unlockAdmin } from "@/lib/gate.functions";
import { ADMIN_FLAG } from "./admin.index";

export const Route = createFileRoute("/admin/entrar")({
  head: () => ({
    meta: [
      { title: "Acesso administrativo — Labs Cyber Portal" },
      { name: "description", content: "Autenticação do console de administração do Labs Cyber Portal." },
      { property: "og:title", content: "Acesso administrativo — Labs Cyber Portal" },
      { property: "og:description", content: "Área restrita do console editorial do Labs." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const router = useRouter();
  const unlock = useServerFn(unlockAdmin);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    setLoading(true);
    setError(null);
    try {
      const result = await unlock({ data: { password } });
      if (result.ok) {
        sessionStorage.setItem(ADMIN_FLAG, "1");
        await router.navigate({ to: "/admin" });
        return;
      }
      setError(
        result.reason === "config"
          ? "Senha de admin não configurada no servidor."
          : "Senha incorreta. Tente novamente.",
      );
    } catch {
      setError("Não foi possível validar agora. Tente de novo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="portal-shell grid min-h-screen place-items-center px-5" data-skin="cyber">
      <div className="aurora" />
      <div className="scanlines" />
      <div className="vignette" />

      <div className="glass relative z-[1] w-full max-w-md p-8">
        <div className="flex items-center gap-3">
          <span className="logo-mark logo-mark-sm">
            <LockKeyhole size={20} />
          </span>
          <div>
            <div className="eyebrow">console // acesso restrito</div>
            <h1 className="display mt-1 text-3xl font-semibold text-foreground">
              LABS<span className="text-signal">.</span>admin
            </h1>
          </div>
        </div>

        <p className="mt-5 text-base leading-7 text-ink-soft">
          Área de login dos nossos agentes IA autônomos de teste e coleta de dados.
        </p>

        <form onSubmit={onSubmit} className="mt-7 grid gap-4">
          <label className="grid gap-2">
            <span className="eyebrow">senha</span>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="admin-input"
              placeholder="••••••••"
            />
          </label>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn-magic justify-center" disabled={loading}>
            {loading ? <Loader2 size={14} className="animate-spin" /> : <LockKeyhole size={14} />}
            entrar no console
          </button>
        </form>

        <Link
          to="/"
          className="mt-7 inline-flex items-center gap-2 text-xs uppercase tracking-[.16em] text-ink-dim transition-colors hover:text-signal"
        >
          <ArrowLeft size={13} /> voltar ao portal
        </Link>
      </div>
    </div>
  );
}
