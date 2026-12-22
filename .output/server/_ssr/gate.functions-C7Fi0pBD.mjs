import { c as createServerFn, i as TSS_SERVER_FUNCTION } from "./createServerFn-Dp-V928M.mjs";
import processModule from "node:process";
//#region node_modules/.nitro/vite/services/ssr/assets/gate.functions-C7Fi0pBD.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
/**
* Verificação da senha de administração.
* A senha vive apenas no servidor, no arquivo .env (ADMIN_PASSWORD).
* Não há cookie de sessão — evita o erro de cookie/sessão em dev (http no Windows)
* e mantém a comparação da senha sempre no servidor (Linux em produção).
*/
var unlockAdmin_createServerFn_handler = createServerRpc({
	id: "a45243c8df85f0dcd82a1873b2ff60d5a588077c290880df705d1c6ae5215591",
	name: "unlockAdmin",
	filename: "src/lib/gate.functions.ts"
}, (opts) => unlockAdmin.__executeServer(opts));
var unlockAdmin = createServerFn({ method: "POST" }).inputValidator((data) => ({ password: String(data?.password ?? "") })).handler(unlockAdmin_createServerFn_handler, async ({ data }) => {
	const { passwordMatches } = await import("./gate.server-qMaiz2hk.mjs");
	const expected = processModule.env["ADMIN_PASSWORD"];
	if (!expected) return {
		ok: false,
		reason: "config"
	};
	if (!data.password || !passwordMatches(data.password, expected)) return {
		ok: false,
		reason: "credenciais"
	};
	return { ok: true };
});
var getPortal_createServerFn_handler = createServerRpc({
	id: "3c48b18e9d3afab79a548a327b064441a3f25c32998d2ced875d247943ce4c4e",
	name: "getPortal",
	filename: "src/lib/gate.functions.ts"
}, (opts) => getPortal.__executeServer(opts));
var getPortal = createServerFn({ method: "GET" }).handler(getPortal_createServerFn_handler, async () => {
	const { getPortalData } = await import("./gate.server-qMaiz2hk.mjs");
	return { portal: getPortalData() };
});
//#endregion
export { getPortal_createServerFn_handler, unlockAdmin_createServerFn_handler };
