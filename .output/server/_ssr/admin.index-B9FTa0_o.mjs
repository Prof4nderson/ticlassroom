import { c as createServerFn, i as TSS_SERVER_FUNCTION } from "./createServerFn-Dp-V928M.mjs";
import { t as getServerFnById } from "../__23tanstack-start-server-fn-resolver-Bu97ZHRi.mjs";
import { c as lazyRouteComponent, l as createFileRoute } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/admin.index-B9FTa0_o.js
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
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
var unlockAdmin = createServerFn({ method: "POST" }).inputValidator((data) => ({ password: String(data?.password ?? "") })).handler(createSsrRpc("a45243c8df85f0dcd82a1873b2ff60d5a588077c290880df705d1c6ae5215591"));
var getPortal = createServerFn({ method: "GET" }).handler(createSsrRpc("3c48b18e9d3afab79a548a327b064441a3f25c32998d2ced875d247943ce4c4e"));
var $$splitComponentImporter = () => import("./admin.index-YQd3ytGP.mjs");
var ADMIN_FLAG = "labs-admin-unlocked";
var Route = createFileRoute("/admin/")({
	loader: () => getPortal(),
	head: () => ({ meta: [
		{ title: "Console de administração — Labs Cyber Portal" },
		{
			name: "description",
			content: "Edite artigos, apps e acessos do Labs Cyber Portal."
		},
		{
			property: "og:title",
			content: "Console de administração — Labs Cyber Portal"
		},
		{
			property: "og:description",
			content: "Área restrita para editar o conteúdo do portal."
		},
		{
			name: "robots",
			content: "noindex"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
//#endregion
export { Route as n, unlockAdmin as r, ADMIN_FLAG as t };
