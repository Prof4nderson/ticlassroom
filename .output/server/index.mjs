globalThis.__nitro_main__ = import.meta.url;
import { i as HTTPError, n as defineLazyEventHandler, t as H3Core } from "./_libs/h3+rou3+srvx.mjs";
import { t as HookableCore } from "./_libs/hookable.mjs";
import { t as FastResponse } from "./_libs/srvx.mjs";
//#region #nitro-vite-setup
function lazyService(loader) {
	let promise, mod;
	return { fetch(req) {
		if (mod) return mod.fetch(req);
		if (!promise) promise = loader().then((_mod) => mod = _mod.default || _mod);
		return promise.then((mod) => mod.fetch(req));
	} };
}
var services = { ["ssr"]: lazyService(() => import("./_ssr/ssr.mjs")) };
globalThis.__nitro_vite_envs__ = services;
//#endregion
//#region #nitro/virtual/public-assets-data
var public_assets_data_default = {
	"/advancedsql.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"804d-UgSFyeVHV6K5ZeBmQGSfqvJ0lcc\"",
		"mtime": "2026-12-22T16:27:57.955Z",
		"size": 32845,
		"path": "../public/advancedsql.html"
	},
	"/favicon.ico": {
		"type": "image/vnd.microsoft.icon",
		"etag": "\"4f95-3RXc3p2mhEAs1WBwaIvE0Y0uu0Y\"",
		"mtime": "2026-12-22T16:27:57.955Z",
		"size": 20373,
		"path": "../public/favicon.ico"
	},
	"/instructions.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"7f2a-6dMTMwti3l5dOPGMgu/hWa7aNUc\"",
		"mtime": "2026-12-22T16:27:57.955Z",
		"size": 32554,
		"path": "../public/instructions.html"
	},
	"/assets/admin.entrar-CyqOk7qN.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"b9a-s+p+DvtI6SxAIKb9SrqmbSBf+SI\"",
		"mtime": "2026-12-22T16:27:57.012Z",
		"size": 2970,
		"path": "../public/assets/admin.entrar-CyqOk7qN.js"
	},
	"/robots.txt": {
		"type": "text/plain; charset=utf-8",
		"etag": "\"a0-CKGXSIe7TSsqDTmGm/nY1t/o5d0\"",
		"mtime": "2026-12-22T16:27:57.954Z",
		"size": 160,
		"path": "../public/robots.txt"
	},
	"/assets/admin.index-CZGMxHYV.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"27ca-gPzeNVT7u3Co05HZ10quEMcUF0E\"",
		"mtime": "2026-12-22T16:27:57.012Z",
		"size": 10186,
		"path": "../public/assets/admin.index-CZGMxHYV.js"
	},
	"/assets/arrow-left-DJ78FHWm.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"a5-70c72HjLi1ImueJ9hfSCM6IvQaY\"",
		"mtime": "2026-12-22T16:27:57.012Z",
		"size": 165,
		"path": "../public/assets/arrow-left-DJ78FHWm.js"
	},
	"/assets/check-ECGcWICT.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"7c-pj8xZJn69HmZE9vhY6VNb3HNLX0\"",
		"mtime": "2026-12-22T16:27:57.012Z",
		"size": 124,
		"path": "../public/assets/check-ECGcWICT.js"
	},
	"/assets/createLucideIcon-DhtSNPbP.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"4a5-31QHPck0CmleGiJxK2damt4kM94\"",
		"mtime": "2026-12-22T16:27:57.012Z",
		"size": 1189,
		"path": "../public/assets/createLucideIcon-DhtSNPbP.js"
	},
	"/assets/routes-BuX1m8yO.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"804b-WZ8hObYvTo8c4Tnf5+g4FtaWWZc\"",
		"mtime": "2026-12-22T16:27:57.012Z",
		"size": 32843,
		"path": "../public/assets/routes-BuX1m8yO.js"
	},
	"/assets/index-DFUXTCct.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"5d98c-rjVsQkInltBpQB+1GY5pj0sQkCQ\"",
		"mtime": "2026-12-22T16:27:57.006Z",
		"size": 383372,
		"path": "../public/assets/index-DFUXTCct.js"
	},
	"/assets/styles-Bi1eRpeN.css": {
		"type": "text/css; charset=utf-8",
		"etag": "\"189ac-RyR2/6evZ/9CatU8m7Po+cQ0S9s\"",
		"mtime": "2026-12-22T16:27:57.012Z",
		"size": 100780,
		"path": "../public/assets/styles-Bi1eRpeN.css"
	},
	"/labs/01logica.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"76fd-eKjz+3ObUZtxOPBRgfl7fN4Tu+Y\"",
		"mtime": "2026-12-22T16:27:57.949Z",
		"size": 30461,
		"path": "../public/labs/01logica.html"
	},
	"/labs/Games/GameCyberDragon.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"7182-7Hz2/V0YxSgmEkPUGzpI745AxOU\"",
		"mtime": "2026-12-22T16:27:57.950Z",
		"size": 29058,
		"path": "../public/labs/Games/GameCyberDragon.html"
	},
	"/labs/Games/GameCyberRaid.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"9d2a-YmxgXnZOSuT7Bm67td8CMM8M460\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 40234,
		"path": "../public/labs/Games/GameCyberRaid.html"
	},
	"/labs/Games/GameIgloo.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"9482-fcHHPXjl+xV/92M3F8t/qufS52M\"",
		"mtime": "2026-12-22T16:27:57.954Z",
		"size": 38018,
		"path": "../public/labs/Games/GameIgloo.html"
	},
	"/labs/Games/GameKeystone.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"5598-0ZIU1u1lF6dgxy2FZM+c1JI5LXc\"",
		"mtime": "2026-12-22T16:27:57.954Z",
		"size": 21912,
		"path": "../public/labs/Games/GameKeystone.html"
	},
	"/labs/Games/GameMagicDragon.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"5fd7-Bvtk3lLOTYvF5A7Sy5igJPgP51c\"",
		"mtime": "2026-12-22T16:27:57.954Z",
		"size": 24535,
		"path": "../public/labs/Games/GameMagicDragon.html"
	},
	"/labs/Games/indexgames.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"1838-epwTdvW5YC+dvMcpUU9xfLcv6Sw\"",
		"mtime": "2026-12-22T16:27:57.954Z",
		"size": 6200,
		"path": "../public/labs/Games/indexgames.html"
	},
	"/labs/VisualLabs/VisualBasicLanguageCommon.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"4941-r/LJZhZrqxW84GwKRbA92c8SQ68\"",
		"mtime": "2026-12-22T16:27:57.949Z",
		"size": 18753,
		"path": "../public/labs/VisualLabs/VisualBasicLanguageCommon.html"
	},
	"/labs/VisualLabs/VisualDataStorage.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"7621-rN2ILY3S1p0jCbOx8Z7QQz8Cd7Y\"",
		"mtime": "2026-12-22T16:27:57.952Z",
		"size": 30241,
		"path": "../public/labs/VisualLabs/VisualDataStorage.html"
	},
	"/labs/VisualLabs/VisualDocker.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"6527-VNDtkM6mSf0tk3l7MC3MHqq6jOM\"",
		"mtime": "2026-12-22T16:27:57.952Z",
		"size": 25895,
		"path": "../public/labs/VisualLabs/VisualDocker.html"
	},
	"/labs/VisualLabs/VisualFlexBox.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"809c-O19L9O8H/+RkRCMaEAFK2vhWRmQ\"",
		"mtime": "2026-12-22T16:27:57.952Z",
		"size": 32924,
		"path": "../public/labs/VisualLabs/VisualFlexBox.html"
	},
	"/labs/VisualLabs/VisualHF.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"7134-8t1GcMRtkVBJF4r4WY3qnMX2FSw\"",
		"mtime": "2026-12-22T16:27:57.952Z",
		"size": 28980,
		"path": "../public/labs/VisualLabs/VisualHF.html"
	},
	"/labs/faetec.jpeg": {
		"type": "image/jpeg",
		"etag": "\"9b42c-JMt3FbhblbKJWw0eXVFZrgNVsl4\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 635948,
		"path": "../public/labs/faetec.jpeg"
	},
	"/labs/VisualLabs/VisualHTML.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"6c2a-VYmRF2kCqNyUvYxXyXangrckHZ4\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 27690,
		"path": "../public/labs/VisualLabs/VisualHTML.html"
	},
	"/labs/VisualLabs/VisualNetProtocols.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"7066-2IbdDP3MyPU9LWV3I3rw3JnrVs0\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 28774,
		"path": "../public/labs/VisualLabs/VisualNetProtocols.html"
	},
	"/labs/VisualLabs/VisualPacMan.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"7e77-6e1hXbhi2tNeGULNANjXCTDV7wo\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 32375,
		"path": "../public/labs/VisualLabs/VisualPacMan.html"
	},
	"/labs/VisualLabs/VisualRegEx.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"7856-JxPNWDidwdOE5ZozRbKLMAIqcH4\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 30806,
		"path": "../public/labs/VisualLabs/VisualRegEx.html"
	},
	"/labs/VisualLabs/VisualSQL.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"75cd-+r+ou3r2p8qkMMiOUkKQUpc7LWM\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 30157,
		"path": "../public/labs/VisualLabs/VisualSQL.html"
	},
	"/labs/VisualLabs/VisualSVG_v2.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"7ea5-TvQlw+hRnoe/wLPtANW66X8pMjU\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 32421,
		"path": "../public/labs/VisualLabs/VisualSVG_v2.html"
	},
	"/labs/VisualLabs/VisualSecOps.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"6d46-wxbZ9NYP4FpQegWS9nkKq90f/mc\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 27974,
		"path": "../public/labs/VisualLabs/VisualSecOps.html"
	},
	"/labs/VisualLabs/VisualVetTeams.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"3280-fHG9mwS+dd7Fi0UANriZ8kfPOgQ\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 12928,
		"path": "../public/labs/VisualLabs/VisualVetTeams.html"
	},
	"/labs/VisualLabs/VusualJS_v2.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"771f-OWCb4v7HF+MYB4NsvUecqGjMiHM\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 30495,
		"path": "../public/labs/VisualLabs/VusualJS_v2.html"
	},
	"/labs/VisualLabs/VusualRegExSubmit.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"435d-W5ufoZ+/q2WHPFTvsF8P48k3hcI\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 17245,
		"path": "../public/labs/VisualLabs/VusualRegExSubmit.html"
	},
	"/labs/VisualLabs/aula_formatos.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"5463-O+vxC5+apPKbYVwmFEWeAXjbL3g\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 21603,
		"path": "../public/labs/VisualLabs/aula_formatos.html"
	},
	"/labs/VisualLabs/exercicios.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"48dd-5BrLxSBw8FMGsvqoDVjQjV4wJlg\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 18653,
		"path": "../public/labs/VisualLabs/exercicios.html"
	},
	"/labs/trilhasb/trilhaspring.html": {
		"type": "text/html; charset=utf-8",
		"etag": "\"5da5-pyqFJOCxmU4lIGImHxJJDTmNrJU\"",
		"mtime": "2026-12-22T16:27:57.951Z",
		"size": 23973,
		"path": "../public/labs/trilhasb/trilhaspring.html"
	},
	"/labs/trilhasb/Spring_Boot_do_zero_Ôö£├í_arquitetura_de_uma_API.pdf": {
		"type": "application/pdf",
		"etag": "\"ea62e-NcyOxieu15iadnq8f8BkUcy+EnA\"",
		"mtime": "2026-12-22T16:27:57.956Z",
		"size": 960046,
		"path": "../public/labs/trilhasb/Spring_Boot_do_zero_Ôö£├í_arquitetura_de_uma_API.pdf"
	},
	"/labs/trilhasb/Spring_Boot_do_zero_├á_arquitetura_de_uma_API.pdf": {
		"type": "application/pdf",
		"etag": "\"ea62e-NcyOxieu15iadnq8f8BkUcy+EnA\"",
		"mtime": "2026-12-22T16:27:57.952Z",
		"size": 960046,
		"path": "../public/labs/trilhasb/Spring_Boot_do_zero_├á_arquitetura_de_uma_API.pdf"
	},
	"/labs/trilhasb/Spring_Boot_do_zero_├ö├Â┬úÔö£├¡_arquitetura_de_uma_API.pdf": {
		"type": "application/pdf",
		"etag": "\"ea62e-NcyOxieu15iadnq8f8BkUcy+EnA\"",
		"mtime": "2026-12-22T16:27:57.953Z",
		"size": 960046,
		"path": "../public/labs/trilhasb/Spring_Boot_do_zero_├ö├Â┬úÔö£├¡_arquitetura_de_uma_API.pdf"
	}
};
//#endregion
//#region #nitro/virtual/public-assets
var publicAssetBases = {};
function isPublicAssetURL(id = "") {
	if (public_assets_data_default[id]) return true;
	for (const base in publicAssetBases) if (id.startsWith(base)) return true;
	return false;
}
//#endregion
//#region node_modules/.pnpm/nitro@3.0.260603-beta_jiti@2.7.0_vite@8.1.5_@types+node@22.20.2_jiti@2.7.0_/node_modules/nitro/dist/runtime/internal/route-rules.mjs
var headers = ((m) => function headersRouteRule(event) {
	for (const [key, value] of Object.entries(m.options || {})) event.res.headers.set(key, value);
});
//#endregion
//#region #nitro/virtual/routing
var findRouteRules = /* @__PURE__ */ (() => {
	const $0 = [{
		name: "headers",
		route: "/assets/**",
		handler: headers,
		options: { "cache-control": "public, max-age=31536000, immutable" }
	}];
	return (m, p) => {
		let r = [];
		if (p.charCodeAt(p.length - 1) === 47) p = p.slice(0, -1) || "/";
		let s = p.split("/");
		if (s.length > 1) {
			if (s[1] === "assets") r.unshift({
				data: $0,
				params: { "_": s.slice(2).join("/") }
			});
		}
		return r;
	};
})();
var _lazy_pg9FIm = defineLazyEventHandler(() => import("./_chunks/ssr-renderer.mjs"));
var findRoute = /* @__PURE__ */ (() => {
	const data = {
		route: "/**",
		handler: _lazy_pg9FIm
	};
	return ((_m, p) => {
		return {
			data,
			params: { "_": p.slice(1) }
		};
	});
})();
[].filter(Boolean);
//#endregion
//#region node_modules/.pnpm/nitro@3.0.260603-beta_jiti@2.7.0_vite@8.1.5_@types+node@22.20.2_jiti@2.7.0_/node_modules/nitro/dist/runtime/internal/error/prod.mjs
var errorHandler = (error, event) => {
	const res = defaultHandler(error, event);
	return new FastResponse(typeof res.body === "string" ? res.body : JSON.stringify(res.body, null, 2), res);
};
function defaultHandler(error, event) {
	const unhandled = error.unhandled ?? !HTTPError.isError(error);
	const { status = 500, statusText = "" } = unhandled ? {} : error;
	if (status === 404) {
		const url = event.url || new URL(event.req.url);
		const baseURL = "/";
		if (/^\/[^/]/.test(baseURL) && !url.pathname.startsWith(baseURL)) return {
			status: 302,
			headers: new Headers({ location: `${baseURL}${url.pathname.slice(1)}${url.search}` })
		};
	}
	const headers = new Headers(unhandled ? {} : error.headers);
	headers.set("content-type", "application/json; charset=utf-8");
	return {
		status,
		statusText,
		headers,
		body: {
			error: true,
			...unhandled ? {
				status,
				unhandled: true
			} : typeof error.toJSON === "function" ? error.toJSON() : {
				status,
				statusText,
				message: error.message
			}
		}
	};
}
//#endregion
//#region #nitro/virtual/error-handler
var errorHandlers = [errorHandler];
async function error_handler_default(error, event) {
	for (const handler of errorHandlers) try {
		const response = await handler(error, event, { defaultHandler });
		if (response) return response;
	} catch (error) {
		console.error(error);
	}
}
//#endregion
//#region #nitro/virtual/app
function createNitroApp() {
	const captureError = (error, errorCtx) => {
		if (errorCtx?.event) {
			const errors = errorCtx.event.req.context?.nitro?.errors;
			if (errors) errors.push({
				error,
				context: errorCtx
			});
		}
	};
	const h3App = createH3App({ onError(error, event) {
		return error_handler_default(error, event);
	} });
	let appHandler = (req) => {
		req.context ||= {};
		req.context.nitro = req.context.nitro || { errors: [] };
		return h3App.fetch(req);
	};
	return {
		fetch: appHandler,
		h3: h3App,
		hooks: void 0,
		captureError
	};
}
function createH3App(config) {
	const h3App = new H3Core(config);
	h3App["~findRoute"] = (event) => findRoute(event.req.method, event.url.pathname);
	h3App["~getMiddleware"] = (event, route) => {
		const pathname = event.url.pathname;
		const method = event.req.method;
		const middleware = [];
		const routeRules = getRouteRules(method, pathname);
		event.context.routeRules = routeRules?.routeRules;
		if (routeRules?.routeRuleMiddleware.length) middleware.push(...routeRules.routeRuleMiddleware);
		if (route?.data?.middleware?.length) middleware.push(...route.data.middleware);
		return middleware;
	};
	return h3App;
}
//#endregion
//#region node_modules/.pnpm/nitro@3.0.260603-beta_jiti@2.7.0_vite@8.1.5_@types+node@22.20.2_jiti@2.7.0_/node_modules/nitro/dist/runtime/internal/app.mjs
var APP_ID = "default";
function useNitroApp() {
	let instance = useNitroApp._instance;
	if (instance) return instance;
	instance = useNitroApp._instance = createNitroApp();
	globalThis.__nitro__ = globalThis.__nitro__ || {};
	globalThis.__nitro__[APP_ID] = instance;
	return instance;
}
function useNitroHooks() {
	const nitroApp = useNitroApp();
	const hooks = nitroApp.hooks;
	if (hooks) return hooks;
	return nitroApp.hooks = new HookableCore();
}
function getRouteRules(method, pathname) {
	const m = findRouteRules(method, pathname);
	if (!m?.length) return { routeRuleMiddleware: [] };
	const routeRules = {};
	for (const layer of m) for (const rule of layer.data) {
		const currentRule = routeRules[rule.name];
		if (currentRule) {
			if (rule.options === false) {
				delete routeRules[rule.name];
				continue;
			}
			if (typeof currentRule.options === "object" && typeof rule.options === "object") currentRule.options = {
				...currentRule.options,
				...rule.options
			};
			else currentRule.options = rule.options;
			currentRule.route = rule.route;
			currentRule.params = {
				...currentRule.params,
				...layer.params
			};
		} else if (rule.options !== false) routeRules[rule.name] = {
			...rule,
			params: layer.params
		};
	}
	const middleware = [];
	const orderedRules = Object.values(routeRules).sort((a, b) => (a.handler?.order || 0) - (b.handler?.order || 0));
	for (const rule of orderedRules) {
		if (rule.options === false || !rule.handler) continue;
		middleware.push(rule.handler(rule));
	}
	return {
		routeRules,
		routeRuleMiddleware: middleware
	};
}
//#endregion
//#region node_modules/.pnpm/nitro@3.0.260603-beta_jiti@2.7.0_vite@8.1.5_@types+node@22.20.2_jiti@2.7.0_/node_modules/nitro/dist/presets/cloudflare/runtime/_module-handler.mjs
function createHandler(hooks) {
	const nitroApp = useNitroApp();
	const nitroHooks = useNitroHooks();
	return {
		async fetch(request, env, context) {
			globalThis.__env__ = env;
			augmentReq(request, {
				env,
				context
			});
			const ctxExt = {};
			const url = new URL(request.url);
			if (hooks.fetch) {
				const res = await hooks.fetch(request, env, context, url, ctxExt);
				if (res) return res;
			}
			return await nitroApp.fetch(request);
		},
		scheduled(controller, env, context) {
			globalThis.__env__ = env;
			context.waitUntil(nitroHooks.callHook("cloudflare:scheduled", {
				controller,
				env,
				context
			}) || Promise.resolve());
		},
		email(message, env, context) {
			globalThis.__env__ = env;
			context.waitUntil(nitroHooks.callHook("cloudflare:email", {
				message,
				event: message,
				env,
				context
			}) || Promise.resolve());
		},
		queue(batch, env, context) {
			globalThis.__env__ = env;
			context.waitUntil(nitroHooks.callHook("cloudflare:queue", {
				batch,
				event: batch,
				env,
				context
			}) || Promise.resolve());
		},
		tail(traces, env, context) {
			globalThis.__env__ = env;
			context.waitUntil(nitroHooks.callHook("cloudflare:tail", {
				traces,
				env,
				context
			}) || Promise.resolve());
		},
		trace(traces, env, context) {
			globalThis.__env__ = env;
			context.waitUntil(nitroHooks.callHook("cloudflare:trace", {
				traces,
				env,
				context
			}) || Promise.resolve());
		}
	};
}
function augmentReq(cfReq, ctx) {
	const req = cfReq;
	req.ip = cfReq.headers.get("cf-connecting-ip") || void 0;
	req.runtime ??= { name: "cloudflare" };
	req.runtime.cloudflare = {
		...req.runtime.cloudflare,
		...ctx
	};
	req.waitUntil = ctx.context?.waitUntil.bind(ctx.context);
}
//#endregion
//#region node_modules/.pnpm/nitro@3.0.260603-beta_jiti@2.7.0_vite@8.1.5_@types+node@22.20.2_jiti@2.7.0_/node_modules/nitro/dist/presets/cloudflare/runtime/cloudflare-module.mjs
var cloudflare_module_default = createHandler({ fetch(cfRequest, env, context, url) {
	if (env.ASSETS && isPublicAssetURL(url.pathname)) return env.ASSETS.fetch(cfRequest);
} });
//#endregion
export { cloudflare_module_default as default };
