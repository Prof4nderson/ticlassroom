import { n as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { d as Link, f as useRouter, p as isRedirect } from "../_libs/@tanstack/react-router+[...].mjs";
import { r as unlockAdmin, t as ADMIN_FLAG } from "./admin.index-B9FTa0_o.mjs";
import { F as ArrowLeft, b as LockKeyhole, x as LoaderCircle } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/admin.entrar-Y1TjY4ek.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function useServerFn(serverFn) {
	const router = useRouter();
	return import_react.useCallback(async (...args) => {
		try {
			const res = await serverFn(...args);
			if (isRedirect(res)) throw res;
			return res;
		} catch (err) {
			if (isRedirect(err)) {
				err.options._fromLocation = router.stores.location.get();
				return router.navigate(router.resolveRedirect(err).options);
			}
			throw err;
		}
	}, [router, serverFn]);
}
function AdminLogin() {
	const router = useRouter();
	const unlock = useServerFn(unlockAdmin);
	const [error, setError] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(false);
	async function onSubmit(event) {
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
			setError(result.reason === "config" ? "Senha de admin não configurada no servidor." : "Senha incorreta. Tente novamente.");
		} catch {
			setError("Não foi possível validar agora. Tente de novo.");
		} finally {
			setLoading(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "portal-shell grid min-h-screen place-items-center px-5",
		"data-skin": "cyber",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "aurora" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "scanlines" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "vignette" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "glass relative z-[1] w-full max-w-md p-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "logo-mark logo-mark-sm",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockKeyhole, { size: 20 })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "eyebrow",
							children: "console // acesso restrito"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
							className: "display mt-1 text-3xl font-semibold text-foreground",
							children: [
								"LABS",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-signal",
									children: "."
								}),
								"admin"
							]
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-5 text-base leading-7 text-ink-soft",
						children: "Área de login dos nossos agentes IA autônomos de teste e coleta de dados."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit,
						className: "mt-7 grid gap-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "grid gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "eyebrow",
									children: "senha"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									name: "password",
									type: "password",
									autoComplete: "current-password",
									required: true,
									className: "admin-input",
									placeholder: "••••••••"
								})]
							}),
							error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-destructive",
								role: "alert",
								children: error
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								className: "btn-magic justify-center",
								disabled: loading,
								children: [loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
									size: 14,
									className: "animate-spin"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockKeyhole, { size: 14 }), "entrar no console"]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/",
						className: "mt-7 inline-flex items-center gap-2 text-xs uppercase tracking-[.16em] text-ink-dim transition-colors hover:text-signal",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { size: 13 }), " voltar ao portal"]
					})
				]
			})
		]
	});
}
//#endregion
export { AdminLogin as component };
