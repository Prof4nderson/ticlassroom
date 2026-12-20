import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowLeft,
  Check,
  FileJson,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";

import { getPortal } from "@/lib/gate.functions";

export const ADMIN_FLAG = "labs-admin-unlocked";

export const Route = createFileRoute("/admin/")({
  loader: () => getPortal(),
  head: () => ({
    meta: [
      { title: "Console de administração — Labs Cyber Portal" },
      { name: "description", content: "Edite artigos, apps e acessos do Labs Cyber Portal." },
      { property: "og:title", content: "Console de administração — Labs Cyber Portal" },
      { property: "og:description", content: "Área restrita para editar o conteúdo do portal." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminConsole,
});

type PortalData = Awaited<ReturnType<typeof getPortal>>["portal"];

const STORAGE_KEY = "labs-portal-draft";

function AdminConsole() {
  const { portal } = Route.useLoaderData();
  const router = useRouter();

  useEffect(() => {
    if (sessionStorage.getItem(ADMIN_FLAG) !== "1") {
      void router.navigate({ to: "/admin/entrar" });
    }
  }, [router]);

  const [draft, setDraft] = useState<PortalData>(portal);
  const [rawJson, setRawJson] = useState(() => JSON.stringify(portal, null, 2));
  const [showJson, setShowJson] = useState(false);
  const [status, setStatus] = useState("rascunho local");

  const articleCount = useMemo(() => draft.articles.length, [draft.articles.length]);
  const update = (patch: Partial<PortalData>) => setDraft((current) => ({ ...current, ...patch }));

  const updateArticle = (index: number, field: "title" | "summary" | "category" | "readTime", value: string) =>
    update({
      articles: draft.articles.map((article, i) => (i === index ? { ...article, [field]: value } : article)),
    });

  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    setRawJson(JSON.stringify(draft, null, 2));
    setStatus("rascunho salvo neste navegador");
  };

  const reset = () => {
    localStorage.removeItem(STORAGE_KEY);
    setDraft(portal);
    setRawJson(JSON.stringify(portal, null, 2));
    setStatus("padrão restaurado");
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "portal.json";
    link.click();
    URL.revokeObjectURL(url);
    setStatus("JSON exportado");
  };

  const importJson = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PortalData;
        setDraft(parsed);
        setRawJson(JSON.stringify(parsed, null, 2));
        setStatus("JSON carregado — salve para aplicar");
      } catch {
        setStatus("JSON inválido");
      }
    };
    reader.readAsText(file);
  };

  const addArticle = () =>
    update({
      articles: [
        ...draft.articles,
        {
          title: "Novo artigo",
          summary: "Descreva o sinal editorial.",
          category: "Categoria",
          date: "Hoje",
          readTime: "5 min",
          href: "#artigos",
          signal: String(draft.articles.length + 1).padStart(2, "0"),
        },
      ],
    });

  const signOut = async () => {
    sessionStorage.removeItem(ADMIN_FLAG);
    await router.navigate({ to: "/admin/entrar" });
  };

  return (
    <div className="portal-shell" data-skin="cyber">
      <div className="aurora" />
      <div className="scanlines" />
      <div className="vignette" />

      <header className="topbar">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-5 py-4 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="logo-mark logo-mark-sm">LB</span>
            <span className="display text-2xl font-bold text-foreground">
              LABS<span className="text-signal">.</span>
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="nav-link flex items-center gap-2 text-xs uppercase tracking-[.16em]"
            >
              <ArrowLeft size={14} /> portal
            </Link>
            <button onClick={signOut} className="btn-magic">
              <LogOut size={14} /> sair
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-[1] mx-auto max-w-[1180px] px-5 pb-24 pt-12 lg:px-8">
        <div className="flex flex-col justify-between gap-5 border-b border-border pb-8 sm:flex-row sm:items-end">
          <div>
            <div className="eyebrow">console // administração</div>
            <h1 className="display mt-3 text-5xl font-semibold text-foreground sm:text-7xl">
              Editar o <span className="text-glow text-signal">sinal.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-8 text-ink-soft">
              Gerencie o conteúdo do portal com um rascunho local e exporte o arquivo
              <span className="mono text-signal"> portal.json</span> para versionar.
            </p>
          </div>
          <div className="glass glass-hover px-5 py-4 text-right">
            <div className="flex items-center justify-end gap-2 text-signal">
              <span className="signal-dot" />
              <span className="mono text-[11px] uppercase tracking-[.15em]">{status}</span>
            </div>
            <p className="mono mt-2 text-[11px] text-ink-dim">
              {articleCount} artigos // {draft.apps.length} apps
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
          <section className="space-y-6">
            <div className="section-label">identidade do portal</div>
            <div className="glass grid gap-5 p-6">
              <label className="grid gap-2">
                <span className="eyebrow">headline</span>
                <input
                  value={draft.site.title}
                  onChange={(e) => update({ site: { ...draft.site, title: e.target.value } })}
                  className="admin-input display text-2xl"
                />
              </label>
              <label className="grid gap-2">
                <span className="eyebrow">descrição</span>
                <textarea
                  value={draft.site.description}
                  onChange={(e) => update({ site: { ...draft.site, description: e.target.value } })}
                  className="admin-input min-h-24"
                />
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div className="section-label flex-1">artigos</div>
              <button onClick={addArticle} className="btn-magic ml-4">
                <Plus size={14} /> novo
              </button>
            </div>

            {draft.articles.map((article, index) => (
              <div className="glass glass-hover relative p-5" key={`${article.signal}-${index}`}>
                <button
                  aria-label="Remover artigo"
                  onClick={() => update({ articles: draft.articles.filter((_, i) => i !== index) })}
                  className="absolute right-4 top-4 text-ink-dim transition hover:text-magenta"
                >
                  <Trash2 size={16} />
                </button>
                <div className="mb-4 flex items-center gap-3">
                  <span className="mono text-sm text-signal">{article.signal}</span>
                  <span className="eyebrow">{article.category}</span>
                </div>
                <div className="grid gap-4">
                  <input
                    aria-label="Título do artigo"
                    value={article.title}
                    onChange={(e) => updateArticle(index, "title", e.target.value)}
                    className="admin-input display text-xl"
                  />
                  <textarea
                    aria-label="Resumo do artigo"
                    value={article.summary}
                    onChange={(e) => updateArticle(index, "summary", e.target.value)}
                    className="admin-input min-h-20"
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <input
                      aria-label="Categoria"
                      value={article.category}
                      onChange={(e) => updateArticle(index, "category", e.target.value)}
                      className="admin-input"
                    />
                    <input
                      aria-label="Tempo de leitura"
                      value={article.readTime}
                      onChange={(e) => updateArticle(index, "readTime", e.target.value)}
                      className="admin-input"
                    />
                  </div>
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-6">
            <div className="section-label">acesso dos alunos</div>
            <div className="glass p-6">
              <label className="grid gap-2">
                <span className="eyebrow">título</span>
                <input
                  value={draft.studentAccess.title}
                  onChange={(e) =>
                    update({ studentAccess: { ...draft.studentAccess, title: e.target.value } })
                  }
                  className="admin-input display text-2xl"
                />
              </label>
              <label className="mt-5 grid gap-2">
                <span className="eyebrow">mensagem</span>
                <textarea
                  value={draft.studentAccess.summary}
                  onChange={(e) =>
                    update({ studentAccess: { ...draft.studentAccess, summary: e.target.value } })
                  }
                  className="admin-input min-h-28"
                />
              </label>
            </div>

            <div className="section-label">arquivo de configuração</div>
            <div className="glass p-6">
              <p className="text-base leading-7 text-ink-soft">
                Use o modo JSON para editar qualquer campo, importar conteúdo ou exportar uma versão
                pronta para o projeto.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button onClick={() => setShowJson(!showJson)} className="btn-magic">
                  <FileJson size={14} /> {showJson ? "fechar JSON" : "abrir JSON"}
                </button>
                <label className="btn-magic cursor-pointer">
                  <Upload size={14} /> importar
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={importJson}
                  />
                </label>
                <button onClick={exportJson} className="btn-magic">
                  <ArrowDownToLine size={14} /> exportar
                </button>
              </div>
              {showJson && (
                <textarea
                  aria-label="JSON do portal"
                  value={rawJson}
                  onChange={(e) => {
                    setRawJson(e.target.value);
                    try {
                      setDraft(JSON.parse(e.target.value));
                    } catch {
                      /* rascunho inválido até o próximo ajuste */
                    }
                  }}
                  className="admin-input mono mt-5 min-h-[360px] w-full text-xs leading-5"
                />
              )}
            </div>
          </section>
        </div>

        <div className="glass sticky bottom-5 z-10 mt-10 flex flex-col justify-between gap-4 p-5 shadow-[0_0_45px_-20px_var(--signal)] sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-base text-ink-soft">
            <Check size={17} className="text-signal" /> As alterações ficam salvas neste navegador.
          </div>
          <div className="flex gap-3">
            <button onClick={reset} className="btn-magic">
              <RotateCcw size={14} /> restaurar
            </button>
            <button onClick={save} className="btn-magic">
              <Save size={14} /> salvar alterações
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
