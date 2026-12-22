import { n as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { A as ChevronRight, C as GraduationCap, E as Flame, M as ChartColumn, N as Bot, O as CodeXml, P as Award, S as Layers, T as Funnel, _ as Menu, c as Sparkles, d as Send, g as Play, i as Trophy, j as Check, k as CircleQuestionMark, l as ShieldCheck, m as Rocket, n as X, o as Target, s as Swords, t as Zap, u as Share2, w as GitBranch, y as Lock } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-DW04Dizv.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var challenges = [
	{
		title: "Modelando uma API de tarefas",
		track: "Spring Boot",
		level: "Intermediário",
		xp: 240,
		duration: "45 min"
	},
	{
		title: "Streams: filtrando pedidos",
		track: "Java",
		level: "Fundamentos",
		xp: 120,
		duration: "25 min",
		done: true
	},
	{
		title: "Validação e DTOs",
		track: "Spring Boot",
		level: "Intermediário",
		xp: 180,
		duration: "35 min"
	},
	{
		title: "Concorrência sem condições de corrida",
		track: "Java",
		level: "Avançado",
		xp: 320,
		duration: "55 min"
	}
];
var roadmap = [
	[
		"Java Fundamentals",
		"Fundamentos, sintaxe e coleções",
		"done"
	],
	[
		"Object Oriented Programming",
		"Abstração, herança e SOLID",
		"active"
	],
	[
		"Advanced Java",
		"Streams, concorrência e JVM",
		"active"
	],
	[
		"Spring Framework",
		"IoC, DI e Application Context",
		"locked"
	],
	[
		"Spring Boot",
		"Auto Configuration e produção",
		"locked"
	],
	[
		"REST APIs",
		"Controllers, DTOs e validação",
		"locked"
	],
	[
		"Spring Data JPA",
		"Persistência e relacionamentos",
		"locked"
	],
	[
		"Security & Testing",
		"JWT, JUnit e Mockito",
		"locked"
	],
	[
		"Cloud & DevOps",
		"Docker, observabilidade e microsserviços",
		"locked"
	]
];
var starterCode = `@RestController
@RequestMapping("/tasks")
public class TaskController {

    @GetMapping
    public List<Task> list() {
        return service.findAll();
    }
}`;
function Index() {
	const [theme, setTheme] = (0, import_react.useState)(() => typeof window !== "undefined" && localStorage.getItem("ti-theme") || "cyber");
	const [workspace, setWorkspace] = (0, import_react.useState)("arena");
	const [mobileOpen, setMobileOpen] = (0, import_react.useState)(false);
	const [code, setCode] = (0, import_react.useState)(() => typeof window !== "undefined" ? localStorage.getItem("ti-code") || starterCode : starterCode);
	const [analysis, setAnalysis] = (0, import_react.useState)(null);
	const [mentorQuestion, setMentorQuestion] = (0, import_react.useState)("");
	const [mentorSent, setMentorSent] = (0, import_react.useState)(false);
	const [completed, setCompleted] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return ["Streams: filtrando pedidos"];
		try {
			const saved = JSON.parse(localStorage.getItem("ti-completed") || "null");
			return Array.isArray(saved) ? saved.filter((item) => typeof item === "string") : ["Streams: filtrando pedidos"];
		} catch {
			return ["Streams: filtrando pedidos"];
		}
	});
	const [notice, setNotice] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		document.documentElement.dataset.theme = theme;
		localStorage.setItem("ti-theme", theme);
	}, [theme]);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("ti-code", code);
	}, [code]);
	(0, import_react.useEffect)(() => {
		localStorage.setItem("ti-completed", JSON.stringify(completed));
	}, [completed]);
	(0, import_react.useEffect)(() => {
		if (!notice) return;
		const timer = window.setTimeout(() => setNotice(null), 3400);
		return () => window.clearTimeout(timer);
	}, [notice]);
	const progress = (0, import_react.useMemo)(() => Math.round(completed.length / challenges.length * 100), [completed]);
	const navItems = [
		{
			id: "arena",
			label: "Challenge Arena",
			icon: Target
		},
		{
			id: "playground",
			label: "Code Playground",
			icon: CodeXml
		},
		{
			id: "mentor",
			label: "AI Coding Mentor",
			icon: Bot
		},
		{
			id: "roadmap",
			label: "Developer Roadmap",
			icon: GitBranch
		},
		{
			id: "analytics",
			label: "Performance Analytics",
			icon: ChartColumn
		},
		{
			id: "portfolio",
			label: "Developer Portfolio",
			icon: GraduationCap
		}
	];
	const toggleChallenge = (title) => {
		setCompleted((current) => current.includes(title) ? current.filter((item) => item !== title) : [...current, title]);
		setNotice(completed.includes(title) ? "Desafio reaberto para você praticar novamente." : "Desafio concluído. Seu progresso foi salvo neste dispositivo.");
	};
	const shareProgress = async () => {
		const shareText = `Estou evoluindo em Java e Spring Boot no TI Classroom: ${progress}% da minha trilha concluída.`;
		try {
			if (navigator.share) {
				await navigator.share({
					title: "Minha evolução no TI Classroom",
					text: shareText
				});
				setNotice("Cartão de evolução compartilhado.");
			} else {
				await navigator.clipboard.writeText(shareText);
				setNotice("Mensagem de evolução copiada para compartilhar onde quiser.");
			}
		} catch {
			setNotice("Compartilhamento cancelado.");
		}
	};
	const analyzeLocally = () => {
		const findings = [];
		if (!code.includes("@RequestMapping")) findings.push("Adicione um mapeamento de rota explícito ao controller.");
		if (code.includes("new ")) findings.push("Prefira injeção de dependências em vez de instanciar serviços manualmente.");
		if (!code.includes("ResponseEntity") && code.includes("@GetMapping")) findings.push("Considere declarar o contrato HTTP com ResponseEntity e status explícitos.");
		setAnalysis(findings.length ? findings.join(" ") : "Nenhum alerta estrutural encontrado pela análise local. Isso não compila nem executa o código; para uma revisão com IA, envie o snippet ao backend autenticado.");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "product-shell",
		"data-theme": theme,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: `product-sidebar ${mobileOpen ? "is-open" : ""}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "brand",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "brand-mark",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodeXml, { size: 19 })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: ["TI", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "CLASSROOM" })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "LEARNING OS · 2.0" })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "mobile-close",
								onClick: () => setMobileOpen(false),
								"aria-label": "Fechar menu",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { size: 18 })
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "sidebar-label",
						children: "Workspace"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", { children: navItems.map(({ id, label, icon: Icon }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						className: `side-nav ${workspace === id ? "active" : ""}`,
						onClick: () => {
							setWorkspace(id);
							setMobileOpen(false);
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { size: 17 }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label }),
							id === "mentor" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { children: "IA" })
						]
					}, id)) }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sidebar-bottom",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "level-mini",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "avatar",
									children: "AS"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Alex Silva" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "Junior Developer" })] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { size: 15 })
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "theme-switcher",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Tema" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: theme === "atual" ? "selected" : "",
									onClick: () => setTheme("atual"),
									children: "A"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: theme === "cyber" ? "selected" : "",
									onClick: () => setTheme("cyber"),
									children: "C"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: theme === "holo" ? "selected" : "",
									onClick: () => setTheme("holo"),
									children: "H"
								})
							]
						})]
					})
				]
			}),
			mobileOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "sidebar-overlay",
				onClick: () => setMobileOpen(false),
				"aria-label": "Fechar menu"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "product-main",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "topbar",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "mobile-menu",
								onClick: () => setMobileOpen(true),
								"aria-label": "Abrir menu",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { size: 21 })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "crumb",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "TI Classroom" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { size: 14 }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: navItems.find((item) => item.id === workspace)?.label })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "top-actions",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "streak",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flame, { size: 16 }), " 7 dias"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "xp-pill",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { size: 15 }), " 1.840 XP"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "top-avatar",
										children: "AS"
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "content",
						children: [
							workspace === "arena" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Arena, {
								progress,
								completed,
								toggleChallenge,
								setWorkspace,
								shareProgress
							}),
							workspace === "playground" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Playground, {
								code,
								setCode,
								analysis,
								analyze: analyzeLocally,
								setWorkspace
							}),
							workspace === "mentor" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mentor, {
								question: mentorQuestion,
								setQuestion: setMentorQuestion,
								sent: mentorSent,
								setSent: setMentorSent
							}),
							workspace === "roadmap" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Roadmap, { progress }),
							workspace === "analytics" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Analytics, { progress }),
							workspace === "portfolio" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Portfolio, {
								progress,
								shareProgress
							})
						]
					}),
					notice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "toast-notice",
						role: "status",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { size: 15 }),
							" ",
							notice
						]
					})
				]
			})
		]
	});
}
function PageIntro({ eyebrow, title, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "page-intro",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "eyebrow",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { size: 13 }),
					" ",
					eyebrow
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: title }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children })
		] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "icon-button",
			"aria-label": "Informação da seção",
			role: "img",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleQuestionMark, { size: 19 })
		})]
	});
}
function Arena({ progress, completed, toggleChallenge, setWorkspace, shareProgress }) {
	const [trackFilter, setTrackFilter] = (0, import_react.useState)("Todos");
	const filteredChallenges = challenges.filter((challenge) => trackFilter === "Todos" || challenge.track === trackFilter);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageIntro, {
			eyebrow: "SPRING BOOT CHALLENGE ARENA",
			title: "Evolua criando software real.",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: "Desafios progressivos para dominar Java e Spring Boot, com feedback claro em cada etapa." })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "hero-grid",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "hero-card",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hero-orb",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rocket, { size: 28 })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "card-kicker",
							children: "PRÓXIMO DESBLOQUEIO"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Spring Framework" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Complete mais 3 desafios de OOP para liberar IoC e Dependency Injection." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "progress-line",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { width: `${progress}%` } })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
							progress,
							"% da etapa atual · ",
							completed.length,
							" de ",
							challenges.length,
							" desafios concluídos"
						] })
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						className: "primary-button",
						onClick: () => setWorkspace("roadmap"),
						children: ["Ver roadmap ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { size: 16 })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						className: "share-progress-button",
						onClick: shareProgress,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { size: 14 }), " Compartilhar evolução"]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rank-card",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "card-heading",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { size: 17 }), " RANKING SEMANAL"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "live-dot",
							children: "VISUAL DEMO"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rank-number",
						children: ["#08 ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "de 124 devs" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rank-row",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rank-avatar",
								children: "ML"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Marina Lima" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "2.460 XP" })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rank-row current",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rank-avatar",
								children: "AS"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Você" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "1.840 XP" })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rank-row",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rank-avatar",
								children: "RC"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Rafael Costa" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "1.720 XP" })
						]
					})
				]
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "section-block",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "section-title",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "card-kicker",
					children: "APRENDIZADO PRÁTICO"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Desafios em destaque" })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "challenge-filters",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Funnel, { size: 14 }), [
						"Todos",
						"Java",
						"Spring Boot"
					].map((filter) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: trackFilter === filter ? "selected" : "",
						onClick: () => setTrackFilter(filter),
						children: filter
					}, filter))]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "challenge-grid",
				children: filteredChallenges.map((challenge) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: `challenge-card ${challenge.done ? "is-done" : ""}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "challenge-top",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "track-tag",
								children: challenge.track
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `status-dot ${challenge.done || completed.includes(challenge.title) ? "done" : ""}`,
								children: challenge.done || completed.includes(challenge.title) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { size: 12 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, { size: 12 })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: challenge.title }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "challenge-meta",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: challenge.level }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: challenge.duration }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [
									"+",
									challenge.xp,
									" XP"
								] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: challenge.done || completed.includes(challenge.title) ? "done-button" : "outline-button",
							onClick: () => toggleChallenge(challenge.title),
							children: challenge.done || completed.includes(challenge.title) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { size: 14 }), " Concluído"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { size: 14 }), " Começar desafio"] })
						})
					]
				}, challenge.title))
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "daily-challenge-banner",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "daily-icon",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { size: 18 })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "card-kicker",
						children: "DESAFIO DO DIA · 240 XP"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Crie um endpoint idempotente" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Pratique PUT, validação e respostas HTTP previsíveis em uma API de tarefas." })
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "outline-button",
					onClick: () => setWorkspace("playground"),
					children: ["Abrir laboratório ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { size: 15 })]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "lower-grid",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "panel mission-panel",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "section-title",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "card-kicker",
							children: "HOJE"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Missões diárias" })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, { size: 19 })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mission",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mission-check",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { size: 13 })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Resolver um exercício Java" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "+80 XP · concluída" })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "1/1" })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mission",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mission-check empty" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Criar um endpoint REST" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "+120 XP · até 23:59" })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "0/1" })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mission",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mission-check empty" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Estudar por 25 minutos" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "+60 XP · até 23:59" })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "0/1" })
						]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "panel battle-panel",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "section-title",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "card-kicker",
							children: "COMPETIÇÃO"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Code Battle" })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Swords, { size: 19 })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Uma sala rápida, critérios objetivos e resultado em tempo real." }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "battle-footer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "online-dot" }), " salas disponíveis após conexão"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "primary-button",
							onClick: () => setWorkspace("playground"),
							children: ["Entrar na arena ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { size: 15 })]
						})]
					})
				]
			})]
		})
	] });
}
function Playground({ code, setCode, analysis, analyze, setWorkspace }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageIntro, {
		eyebrow: "CODE PLAYGROUND · JAVA",
		title: "Construa. Revise. Melhore.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: "Um espaço seguro para praticar Java e Spring Boot. A análise local não executa código arbitrário no navegador." })
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "playground-layout",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "code-panel",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "editor-toolbar",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodeXml, { size: 15 }), " TaskController.java"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "language-badge",
						children: "JAVA"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "editor-wrap",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "line-numbers",
						children: code.split("\n").map((_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: String(index + 1).padStart(2, "0") }, index))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						value: code,
						onChange: (event) => setCode(event.target.value),
						spellCheck: false,
						"aria-label": "Editor de código Java"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "editor-actions",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "primary-button",
							onClick: analyze,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { size: 15 }), " Analisar código"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "outline-button",
							onClick: () => setCode(starterCode),
							children: "Restaurar exemplo"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "safe-note",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { size: 14 }), " sem execução no browser"]
						})
					]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			className: "feedback-panel",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "feedback-head",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "card-kicker",
						children: "FEEDBACK"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Code quality" })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "score",
						children: [analysis ? "82" : "—", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "/100" })]
					})]
				}),
				analysis ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "analysis-result",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "result-icon",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { size: 17 })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: analysis })]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "empty-feedback",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bot, { size: 25 }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Seu feedback aparecerá aqui." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "A análise local identifica padrões estruturais. A revisão com Groq/RAG exige backend autenticado e uma aula vinculada." })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "feedback-row",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Estrutura" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Boa" })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "feedback-row",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Legibilidade" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Boa" })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "feedback-row",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Testes" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
						className: "muted",
						children: "Não avaliado"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "mentor-link",
					onClick: () => setWorkspace("mentor"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bot, { size: 15 }),
						" Pedir orientação ao mentor ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { size: 14 })
					]
				})
			]
		})]
	})] });
}
function Mentor({ question, setQuestion, sent, setSent }) {
	const [mode, setMode] = (0, import_react.useState)("professor");
	const modeCopy = {
		professor: "Explicação detalhada, contexto e exemplos antes da prática.",
		mentor: "Pistas progressivas para você raciocinar sem receber a solução de primeira.",
		review: "Estrutura de revisão para problemas, riscos e melhorias no seu código."
	}[mode];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageIntro, {
		eyebrow: "AI CODING MENTOR",
		title: "Aprenda com perguntas melhores.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: "Escolha o modo que combina com seu momento. O backend existente suporta Coder, Groq e revisão assíncrona via RAG." })
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mentor-grid",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "mentor-main",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mode-tabs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: mode === "professor" ? "selected" : "",
							onClick: () => setMode("professor"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraduationCap, { size: 16 }), " Professor"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: mode === "mentor" ? "selected" : "",
							onClick: () => setMode("mentor"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, { size: 16 }), " Mentor"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: mode === "review" ? "selected" : "",
							onClick: () => setMode("review"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { size: 16 }), " Code Review"]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mode-description",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { size: 14 }),
						" ",
						modeCopy
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "chat-space",
					children: sent ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "chat-bubble user",
						children: question
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "chat-bubble assistant",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "assistant-icon",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bot, { size: 15 })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Mentor pronto para ajudar" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								"Sua pergunta foi preparada para envio ao serviço de IA. Para obter uma resposta real, conecte esta tela a uma sessão autenticada e a uma aula existente pelo contrato ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "POST /api/rag/chat" }),
								"."
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "O sistema não afirma ter executado ou compilado código." })
						] })]
					})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mentor-empty",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mentor-orbit",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bot, { size: 28 })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "O que você está construindo?" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Conte seu bloqueio. Eu guio o raciocínio sem entregar a solução de primeira." })
						]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "prompt-box",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						value: question,
						onChange: (event) => setQuestion(event.target.value),
						placeholder: "Ex.: por que meu @Transactional não está persistindo?"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: "send-button",
						disabled: !question.trim(),
						onClick: () => setSent(true),
						"aria-label": "Enviar pergunta",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { size: 17 })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "suggestions",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setQuestion("Como aplicar SOLID neste service?"),
							children: "Como aplicar SOLID?"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setQuestion("Explique este erro de injeção de dependência"),
							children: "Explicar um erro"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setQuestion("Como testar este controller com Mockito?"),
							children: "Criar testes"
						})
					]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			className: "mentor-side",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "panel",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "card-kicker",
						children: "SUA SESSÃO"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "O caminho do mentor" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mentor-step done",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { size: 14 }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Contexto compreendido" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mentor-step active",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Escolha uma pergunta" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mentor-step",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Receba uma pista" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mentor-step",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Aplique e reflita" })]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "panel privacy-note",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { size: 18 }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Transparência por padrão" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "O mentor distingue sugestões locais de respostas geradas por IA e nunca simula uma compilação." })
				]
			})]
		})]
	})] });
}
function Roadmap({ progress }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageIntro, {
			eyebrow: "DEVELOPER ROADMAP",
			title: "Seu próximo nível está visível.",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: "Uma jornada guiada de Java até Cloud & DevOps, com desbloqueios baseados em conhecimento." })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "roadmap-summary",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "roadmap-ring",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [progress, "%"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "progresso" })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "card-kicker",
						children: "TRILHA PRINCIPAL"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Java + Spring Boot" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Você está construindo a base de OOP. Complete os desafios ativos para avançar." })
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "roadmap-stat",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "1.840" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "XP acumulado" })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "roadmap-stat",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "7" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "dias de sequência" })]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "roadmap-track",
			children: roadmap.map(([title, desc, state], index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `roadmap-node ${state}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "node-marker",
					children: state === "done" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { size: 15 }) : state === "locked" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { size: 14 }) : index + 1
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "node-card",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "node-index",
							children: ["ETAPA ", String(index + 1).padStart(2, "0")]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: title }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: desc })
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "node-meta",
						children: [state === "done" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "complete-label",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { size: 13 }), " concluído"]
						}) : state === "active" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "active-label",
							children: "em progresso"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "bloqueado" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { size: 15 })]
					})]
				})]
			}, title))
		})
	] });
}
function Analytics({ progress }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageIntro, {
			eyebrow: "AI PERFORMANCE ANALYTICS",
			title: "Dados para estudar melhor.",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: ["Indicadores baseados nas atividades registradas nesta sessão.", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "demo-badge",
				children: "MODO DEMO · SEM BACKEND CONECTADO"
			})] })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "metric-grid",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "metric-card",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClockIcon, {}) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "4h 32m" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "tempo de estudo · esta semana" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "+18% vs. semana anterior" })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "metric-card",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, { size: 18 }) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "78%" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "taxa de acerto" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "+6% nos últimos 7 dias" })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "metric-card",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { size: 18 }) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [progress, "%"] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "progresso na trilha" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "2 etapas em andamento" })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "metric-card",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { size: 18 }) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "06" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "conquistas desbloqueadas" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "próxima a 160 XP" })
					]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "analytics-grid",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel chart-panel",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "section-title",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "card-kicker",
						children: "RITMO DE EVOLUÇÃO"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "XP por dia" })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "chart-legend",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}), " XP ganho"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bar-chart",
					children: [
						38,
						55,
						42,
						76,
						62,
						88,
						48
					].map((height, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bar-column",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "bar",
							style: { height: `${height}%` }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: [
							"S",
							"T",
							"Q",
							"Q",
							"S",
							"S",
							"D"
						][index] })]
					}, index))
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel skills-panel",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "section-title",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "card-kicker",
							children: "MAPA DE COMPETÊNCIAS"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Onde focar agora" })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { size: 18 })]
					}),
					[
						["Java core", 82],
						["OOP & SOLID", 64],
						["Spring Boot", 31],
						["Testes", 22]
					].map(([label, value]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "skill-row",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [value, "%"] })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "skill-track",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { style: { width: `${value}%` } })
						})]
					}, label)),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "recommendation",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { size: 15 }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Próxima recomendação" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
							"Pratique injeção de dependência antes de avançar."
						] })]
					})
				]
			})]
		})
	] });
}
function ClockIcon() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "clock-icon",
		children: "◷"
	});
}
function Portfolio({ progress, shareProgress }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageIntro, {
			eyebrow: "DEVELOPER PORTFOLIO",
			title: "Mostre sua evolução, não só o resultado.",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: "Um perfil público opcional para compartilhar conquistas educacionais, projetos e tecnologias estudadas." })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "portfolio-header",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "portfolio-avatar",
					children: "AS"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "card-kicker",
						children: "JUNIOR DEVELOPER"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Alex Silva" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Construindo APIs robustas com Java e Spring Boot." }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "tech-pills",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Java" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Spring Boot" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "PostgreSQL" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Docker" })
						]
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "outline-button",
					onClick: shareProgress,
					children: ["Compartilhar perfil ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { size: 14 })]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "portfolio-grid",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "section-title",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Conquistas recentes" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { size: 18 })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "badge-grid",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "badge-item",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "badge-icon gold",
									children: "♢"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Primeiro desafio" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "Concluiu seu primeiro exercício" })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "badge-item",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "badge-icon cyan",
									children: "7"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Em sequência" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "7 dias estudando" })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "badge-item locked-badge",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "badge-icon",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { size: 18 })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "API Builder" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "Complete 3 projetos" })
							]
						})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel portfolio-progress",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "card-kicker",
						children: "TRILHA ATUAL"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Java + Spring Boot" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "progress-line",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { width: `${progress}%` } })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [progress, "%"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: " · 2 de 9 etapas iniciadas" })] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						className: "mentor-link",
						children: ["Ver detalhes ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { size: 14 })]
					})
				]
			})]
		})
	] });
}
//#endregion
export { Index as component };
