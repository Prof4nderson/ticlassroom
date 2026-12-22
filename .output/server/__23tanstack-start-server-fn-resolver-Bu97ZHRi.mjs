//#region node_modules/.nitro/vite/services/ssr/assets/__23tanstack-start-server-fn-resolver-Bu97ZHRi.js
var manifest = {
	"3c48b18e9d3afab79a548a327b064441a3f25c32998d2ced875d247943ce4c4e": {
		functionName: "getPortal_createServerFn_handler",
		importer: () => import("./_ssr/gate.functions-C7Fi0pBD.mjs")
	},
	"a45243c8df85f0dcd82a1873b2ff60d5a588077c290880df705d1c6ae5215591": {
		functionName: "unlockAdmin_createServerFn_handler",
		importer: () => import("./_ssr/gate.functions-C7Fi0pBD.mjs")
	}
};
async function getServerFnById(id, access) {
	const serverFnInfo = manifest[id];
	if (!serverFnInfo) throw new Error("Server function info not found for " + id);
	const fnModule = serverFnInfo.module ?? await serverFnInfo.importer();
	if (!fnModule) throw new Error("Server function module not resolved for " + id);
	const action = fnModule[serverFnInfo.functionName];
	if (!action) throw new Error("Server function module export not resolved for serverFn ID: " + id);
	return action;
}
//#endregion
export { getServerFnById as t };
