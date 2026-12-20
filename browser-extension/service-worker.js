const NATIVE_HOST = 'com.professoranderson.ticlassroom.control';
const PAGE_SOURCE = 'ti-classroom-control';
const EXT_SOURCE = 'ti-classroom-control-extension';
const MAX_BYTES = 8192;
const SESSION_RE = /^[A-Za-z0-9_-]{8,128}$/;
const REQUEST_RE = /^[A-Za-z0-9_-]{1,64}$/;
const KEY_RE = /^(Key[A-Z]|Digit[0-9]|F([1-9]|1[0-2])|Enter|Escape|Backspace|Tab|Space|Arrow(Up|Down|Left|Right)|Home|End|PageUp|PageDown|Insert|Delete|Shift(Left|Right)|Control(Left|Right)|Alt(Left|Right)|CapsLock|NumLock|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Backquote|Comma|Period|Slash)$/;
const ORIGINS = new Set(['https://devops2.professor-anderson.com', 'http://localhost:5173']);
const clients = new Set();
const pendingControl = new Map();
const clientSessions = new Map();
const pendingStatus = [];
let nativePort = null;
let nativeConnecting = false;

const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const exactKeys = (value, keys) => plain(value) && Object.keys(value).sort().join(',') === [...keys].sort().join(',');
const bytes = value => new TextEncoder().encode(JSON.stringify(value)).length;
const string = (v, min, max) => typeof v === 'string' && v.length >= min && v.length <= max;
const validSession = value => string(value, 8, 128) && SESSION_RE.test(value);
const validRequestId = value => string(value, 1, 64) && REQUEST_RE.test(value);

function validEvent(event) {
  if (!plain(event) || typeof event.type !== 'string') return false;
  switch (event.type) {
    case 'mouse_move': return exactKeys(event, ['type', 'x', 'y']) && Number.isFinite(event.x) && Number.isFinite(event.y) && event.x >= 0 && event.x <= 1 && event.y >= 0 && event.y <= 1;
    case 'mouse_button': return exactKeys(event, ['type', 'button', 'down']) && ['left', 'right', 'middle'].includes(event.button) && typeof event.down === 'boolean';
    case 'wheel': return exactKeys(event, ['type', 'delta']) && Number.isInteger(event.delta) && event.delta !== 0 && Math.abs(event.delta) <= 1200;
    case 'key': return exactKeys(event, ['type', 'code', 'down']) && typeof event.code === 'string' && KEY_RE.test(event.code) && typeof event.down === 'boolean';
    default: return false;
  }
}

function validPageRequest(message) {
  if (!exactKeys(message, ['source', 'type', 'requestId', 'payload']) || message.source !== PAGE_SOURCE || !validRequestId(message.requestId) || !plain(message.payload)) return false;
  const p = message.payload;
  switch (message.type) {
    case 'STATUS': return exactKeys(p, []);
    case 'REQUEST_CONTROL': return exactKeys(p, ['sessionId', 'teacherName', 'leaseSeconds']) && validSession(p.sessionId) && string(p.teacherName, 1, 80) && p.teacherName.trim().length > 0 && Number.isInteger(p.leaseSeconds) && p.leaseSeconds >= 15 && p.leaseSeconds <= 300;
    case 'INPUT': return exactKeys(p, ['sessionId', 'event']) && validSession(p.sessionId) && validEvent(p.event);
    case 'REVOKE': return exactKeys(p, ['sessionId', 'reason']) && validSession(p.sessionId) && string(p.reason, 1, 80);
    default: return false;
  }
}

function validNativeResponse(message) {
  if (!plain(message) || typeof message.type !== 'string' || bytes(message) > MAX_BYTES) return false;
  switch (message.type) {
    case 'STATUS':
      return (exactKeys(message, ['type', 'available', 'active']) || exactKeys(message, ['type', 'available', 'active', 'sessionId'])) && typeof message.available === 'boolean' && typeof message.active === 'boolean' && (!message.active || validSession(message.sessionId)) && (message.sessionId === undefined || validSession(message.sessionId));
    case 'CONTROL_RESULT':
      return (exactKeys(message, ['type', 'requestId', 'granted', 'sessionId']) || exactKeys(message, ['type', 'requestId', 'granted', 'sessionId', 'leaseEndsAt'])) && validRequestId(message.requestId) && typeof message.granted === 'boolean' && validSession(message.sessionId) && (!message.granted || (typeof message.leaseEndsAt === 'number' && Number.isFinite(message.leaseEndsAt)));
    case 'CONTROL_REVOKED':
      return exactKeys(message, ['type', 'sessionId', 'reason']) && validSession(message.sessionId) && string(message.reason, 1, 80);
    default: return false;
  }
}

function reply(client, type, requestId, payload) {
  if (!client || !clients.has(client)) return;
  const message = { source: EXT_SOURCE, type, requestId: requestId ?? null, payload };
  if (bytes(message) > MAX_BYTES) return;
  try { client.postMessage(message); } catch (_) { /* disconnected */ }
}

function error(client, requestId, code, message) {
  reply(client, 'ERROR', requestId, { code, message });
}

function closeNative() {
  const p = nativePort;
  nativePort = null;
  if (!p) return;
  try { p.disconnect(); } catch (_) { /* already disconnected */ }
}

function ensureNative() {
  if (nativePort || nativeConnecting || clients.size === 0) return;
  nativeConnecting = true;
  try {
    const port = chrome.runtime.connectNative(NATIVE_HOST);
    nativePort = port;
    nativeConnecting = false;
    port.onMessage.addListener(onNativeMessage);
    port.onDisconnect.addListener(() => {
      if (nativePort === port) nativePort = null;
      nativeConnecting = false;
      const err = chrome.runtime.lastError;
      for (const item of pendingControl.values()) error(item.client, item.pageRequestId, 'NATIVE_DISCONNECTED', 'Agente Windows desconectado.');
      pendingControl.clear();
      for (const item of pendingStatus.splice(0)) reply(item.client, 'STATUS', item.requestId, { available: false, active: false });
      for (const client of clients) reply(client, 'STATUS', null, { available: false, active: false });
      void err;
    });
  } catch (_) {
    nativeConnecting = false;
    nativePort = null;
  }
}

function sendNative(message) {
  ensureNative();
  if (!nativePort) return false;
  try {
    if (bytes(message) > MAX_BYTES) return false;
    nativePort.postMessage(message);
    return true;
  } catch (_) {
    closeNative();
    return false;
  }
}

function onNativeMessage(message) {
  if (!validNativeResponse(message)) {
    closeNative();
    return;
  }
  if (message.type === 'STATUS') {
    const item = pendingStatus.shift();
    if (item) reply(item.client, 'STATUS', item.requestId, { available: message.available, active: message.active, ...(message.sessionId ? { sessionId: message.sessionId } : {}) });
    else for (const client of clients) reply(client, 'STATUS', null, { available: message.available, active: message.active, ...(message.sessionId ? { sessionId: message.sessionId } : {}) });
  } else if (message.type === 'CONTROL_RESULT') {
    const pending = pendingControl.get(message.requestId);
    if (!pending) return;
    pendingControl.delete(message.requestId);
    if (message.sessionId !== pending.sessionId) {
      error(pending.client, pending.pageRequestId, 'NATIVE_PROTOCOL_ERROR', 'Resposta de sessão inválida do agente.');
      closeNative();
      return;
    }
    if (message.granted) clientSessions.set(pending.client, message.sessionId);
    const payload = { granted: message.granted, sessionId: message.sessionId, ...(message.leaseEndsAt !== undefined ? { leaseEndsAt: message.leaseEndsAt } : {}) };
    reply(pending.client, 'CONTROL_RESULT', pending.pageRequestId, payload);
  } else if (message.type === 'CONTROL_REVOKED') {
    for (const [client, sessionId] of clientSessions) if (sessionId === message.sessionId) clientSessions.delete(client);
    for (const client of clients) reply(client, 'CONTROL_REVOKED', null, { sessionId: message.sessionId, reason: message.reason });
    for (const client of clients) reply(client, 'STATUS', null, { available: true, active: false });
  }
}

chrome.runtime.onConnect.addListener(client => {
  if (client.name !== 'ti-classroom-control') { client.disconnect(); return; }
  const senderUrl = client.sender && client.sender.url;
  let origin = '';
  try { origin = new URL(senderUrl).origin; } catch (_) { /* reject */ }
  if (!ORIGINS.has(origin)) { client.disconnect(); return; }
  clients.add(client);
  ensureNative();
  client.onMessage.addListener(message => {
    if (!clients.has(client)) return;
    if (!plain(message) || bytes(message) > MAX_BYTES || !validPageRequest(message)) {
      const id = plain(message) && validRequestId(message.requestId) ? message.requestId : null;
      error(client, id, 'INVALID_MESSAGE', 'Solicitação inválida.');
      return;
    }
    if (message.type === 'STATUS') {
      if (!nativePort && !nativeConnecting) ensureNative();
      if (!nativePort || !sendNative({ type: 'STATUS' })) reply(client, 'STATUS', message.requestId, { available: false, active: false });
      else pendingStatus.push({ client, requestId: message.requestId });
      return;
    }
    if (!nativePort) {
      error(client, message.requestId, 'NATIVE_UNAVAILABLE', 'Agente Windows indisponível.');
      return;
    }
    if (message.type === 'REQUEST_CONTROL') {
      const nativeRequestId = crypto.randomUUID().replaceAll('-', '_');
      pendingControl.set(nativeRequestId, { client, pageRequestId: message.requestId, sessionId: message.payload.sessionId });
      if (!sendNative({ type: 'REQUEST_CONTROL', requestId: nativeRequestId, sessionId: message.payload.sessionId, teacherName: message.payload.teacherName, leaseSeconds: message.payload.leaseSeconds })) {
        pendingControl.delete(nativeRequestId);
        error(client, message.requestId, 'NATIVE_UNAVAILABLE', 'Não foi possível contatar o agente Windows.');
      }
    } else if (message.type === 'INPUT') {
      if (clientSessions.get(client) !== message.payload.sessionId) {
        error(client, message.requestId, 'SESSION_NOT_OWNED', 'Esta página não possui uma sessão de controle aprovada.');
        return;
      }
      if (!sendNative({ type: 'INPUT', sessionId: message.payload.sessionId, event: message.payload.event })) error(client, message.requestId, 'NATIVE_UNAVAILABLE', 'Agente Windows indisponível.');
    } else if (message.type === 'REVOKE') {
      if (clientSessions.get(client) !== message.payload.sessionId) {
        error(client, message.requestId, 'SESSION_NOT_OWNED', 'Esta página não possui esta sessão de controle.');
        return;
      }
      if (!sendNative({ type: 'REVOKE', sessionId: message.payload.sessionId, reason: message.payload.reason })) error(client, message.requestId, 'NATIVE_UNAVAILABLE', 'Agente Windows indisponível.');
    }
  });
  client.onDisconnect.addListener(() => {
    const ownedSession = clientSessions.get(client);
    if (ownedSession) sendNative({ type: 'REVOKE', sessionId: ownedSession, reason: 'page_disconnect' });
    clientSessions.delete(client);
    for (const [id, item] of pendingControl) {
      if (item.client !== client) continue;
      sendNative({ type: 'REVOKE', sessionId: item.sessionId, reason: 'page_disconnect' });
      pendingControl.delete(id);
    }
    clients.delete(client);
    for (let i = pendingStatus.length - 1; i >= 0; i--) if (pendingStatus[i].client === client) pendingStatus.splice(i, 1);
    if (clients.size === 0) closeNative();
  });
});
