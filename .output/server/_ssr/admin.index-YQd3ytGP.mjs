import { n as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { d as Link, f as useRouter } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as Route, t as ADMIN_FLAG } from "./admin.index-B9FTa0_o.mjs";
import { D as FileBraces, F as ArrowLeft, I as ArrowDownToLine, a as Trash2, f as Save, h as Plus, j as Check, p as RotateCcw, r as Upload, v as LogOut } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/admin.index-YQd3ytGP.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var STORAGE_KEY = "labs-portal-draft";
function AdminConsole() {
	const { portal } = Route.useLoaderData();
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		if (sessionStorage.getItem("labs-admin-unlocked") !== "1") router.navigate({ to: "/admin/entrar" });
	}, [router]);
	const [draft, setDraft] = (0, import_react.useState)(portal);
	const [rawJson, setRawJson] = (0, import_react.useState)(() => JSON.stringify(portal, null, 2));
	const [showJson, setShowJson] = (0, import_react.useState)(false);
	const [status, setStatus] = (0, import_react.useState)("rascunho local");
	const articleCount = (0, import_react.useMemo)(() => draft.articles.length, [draft.articles.length]);
	const update = (patch) => setDraft((current) => ({
		...current,
		...patch
	}));
	const updateArticle = (index, field, value) => update({ articles: draft.articles.map((article, i) => i === index ? {
		...article,
		[field]: value
	} : article) });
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
	const importJson = (event) => {
		const file = event.target.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			try {
				const parsed = JSON.parse(String(reader.result));
				setDraft(parsed);
				setRawJson(JSON.stringify(parsed, null, 2));
				setStatus("JSON carregado — salve para aplicar");
			} catch {
				setStatus("JSON inválido");
			}
		};
		reader.readAsText(file);
	};
	const addArticle = () => update({ articles: [...draft.articles, {
		title: "Novo artigo",
		summary: "Descreva o sinal editorial.",
		category: "Categoria",
		date: "Hoje",
		readTime: "5 min",
		href: "#artigos",
		signal: String(draft.articles.length + 1).padStart(2, "0")
	}] });
	const signOut = async () => {
		sessionStorage.removeItem(ADMIN_FLAG);
		await router.navigate({ to: "/admin/entrar" });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "portal-shell",
		"data-skin": "cyber",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "aurora" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "scanlines" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "vignette" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "topbar",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-5 py-4 lg:px-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/",
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "logo-mark logo-mark-sm",
							children: "LB"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "display text-2xl font-bold text-foreground",
							children: ["LABS", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-signal",
								children: "."
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/",
							className: "nav-link flex items-center gap-2 text-xs uppercase tracking-[.16em]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { size: 14 }), " portal"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: signOut,
							className: "btn-magic",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { size: 14 }), " sair"]
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "relative z-[1] mx-auto max-w-[1180px] px-5 pb-24 pt-12 lg:px-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col justify-between gap-5 border-b border-border pb-8 sm:flex-row sm:items-end",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "eyebrow",
								children: "console // administração"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
								className: "display mt-3 text-5xl font-semibold text-foreground sm:text-7xl",
								children: ["Editar o ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-glow text-signal",
									children: "sinal."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-4 max-w-xl text-lg leading-8 text-ink-soft",
								children: [
									"Gerencie o conteúdo do portal com um rascunho local e exporte o arquivo",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mono text-signal",
										children: " portal.json"
									}),
									" para versionar."
								]
							})
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass glass-hover px-5 py-4 text-right",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-end gap-2 text-signal",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "signal-dot" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mono text-[11px] uppercase tracking-[.15em]",
									children: status
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mono mt-2 text-[11px] text-ink-dim",
								children: [
									articleCount,
									" artigos // ",
									draft.apps.length,
									" apps"
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-10 grid gap-6 lg:grid-cols-[1.1fr_.9fr]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "space-y-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "section-label",
									children: "identidade do portal"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "glass grid gap-5 p-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "grid gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "eyebrow",
											children: "headline"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											value: draft.site.title,
											onChange: (e) => update({ site: {
												...draft.site,
												title: e.target.value
											} }),
											className: "admin-input display text-2xl"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "grid gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "eyebrow",
											children: "descrição"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											value: draft.site.description,
											onChange: (e) => update({ site: {
												...draft.site,
												description: e.target.value
											} }),
											className: "admin-input min-h-24"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "section-label flex-1",
										children: "artigos"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: addArticle,
										className: "btn-magic ml-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { size: 14 }), " novo"]
									})]
								}),
								draft.articles.map((article, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "glass glass-hover relative p-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											"aria-label": "Remover artigo",
											onClick: () => update({ articles: draft.articles.filter((_, i) => i !== index) }),
											className: "absolute right-4 top-4 text-ink-dim transition hover:text-magenta",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { size: 16 })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mb-4 flex items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mono text-sm text-signal",
												children: article.signal
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "eyebrow",
												children: article.category
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid gap-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													"aria-label": "Título do artigo",
													value: article.title,
													onChange: (e) => updateArticle(index, "title", e.target.value),
													className: "admin-input display text-xl"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
													"aria-label": "Resumo do artigo",
													value: article.summary,
													onChange: (e) => updateArticle(index, "summary", e.target.value),
													className: "admin-input min-h-20"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid gap-4 sm:grid-cols-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														"aria-label": "Categoria",
														value: article.category,
														onChange: (e) => updateArticle(index, "category", e.target.value),
														className: "admin-input"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														"aria-label": "Tempo de leitura",
														value: article.readTime,
														onChange: (e) => updateArticle(index, "readTime", e.target.value),
														className: "admin-input"
													})]
												})
											]
										})
									]
								}, `${article.signal}-${index}`))
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "space-y-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "section-label",
									children: "acesso dos alunos"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "glass p-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "grid gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "eyebrow",
											children: "título"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											value: draft.studentAccess.title,
											onChange: (e) => update({ studentAccess: {
												...draft.studentAccess,
												title: e.target.value
											} }),
											className: "admin-input display text-2xl"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "mt-5 grid gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "eyebrow",
											children: "mensagem"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											value: draft.studentAccess.summary,
											onChange: (e) => update({ studentAccess: {
												...draft.studentAccess,
												summary: e.target.value
											} }),
											className: "admin-input min-h-28"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "section-label",
									children: "arquivo de configuração"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "glass p-6",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-base leading-7 text-ink-soft",
											children: "Use o modo JSON para editar qualquer campo, importar conteúdo ou exportar uma versão pronta para o projeto."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-5 flex flex-wrap gap-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: () => setShowJson(!showJson),
													className: "btn-magic",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileBraces, { size: 14 }),
														" ",
														showJson ? "fechar JSON" : "abrir JSON"
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "btn-magic cursor-pointer",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { size: 14 }),
														" importar",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "file",
															accept: "application/json,.json",
															className: "hidden",
															onChange: importJson
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: exportJson,
													className: "btn-magic",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownToLine, { size: 14 }), " exportar"]
												})
											]
										}),
										showJson && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											"aria-label": "JSON do portal",
											value: rawJson,
											onChange: (e) => {
												setRawJson(e.target.value);
												try {
													setDraft(JSON.parse(e.target.value));
												} catch {}
											},
											className: "admin-input mono mt-5 min-h-[360px] w-full text-xs leading-5"
										})
									]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass sticky bottom-5 z-10 mt-10 flex flex-col justify-between gap-4 p-5 shadow-[0_0_45px_-20px_var(--signal)] sm:flex-row sm:items-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 text-base text-ink-soft",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
								size: 17,
								className: "text-signal"
							}), " As alterações ficam salvas neste navegador."]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: reset,
								className: "btn-magic",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { size: 14 }), " restaurar"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: save,
								className: "btn-magic",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { size: 14 }), " salvar alterações"]
							})]
						})]
					})
				]
			})
		]
	});
}
//#endregion
export { AdminConsole as component };
