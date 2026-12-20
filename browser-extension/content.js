(() => {
  'use strict';

  const PAGE_SOURCE = 'ti-classroom-control';
  const EXT_SOURCE = 'ti-classroom-control-extension';
  const MAX_BYTES = 8192;
  const SESSION_RE = /^[A-Za-z0-9_-]{8,128}$/;
  const REQUEST_RE = /^[A-Za-z0-9_-]{1,64}$/;
  const KEY_RE = /^(Key[A-Z]|Digit[0-9]|F([1-9]|1[0-2])|Enter|Escape|Backspace|Tab|Space|Arrow(Up|Down|Left|Right)|Home|End|PageUp|PageDown|Insert|Delete|Shift(Left|Right)|Control(Left|Right)|Alt(Left|Right)|CapsLock|NumLock|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Backquote|Comma|Period|Slash)$/;
  let port = null;

  const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const exactKeys = (value, keys) => plain(value) && Object.keys(value).sort().join(',') === [...keys].sort().join(',');
  const bytes = value => new TextEncoder().encode(JSON.stringify(value)).length;
  const boundedString = (v, min, max) => typeof v === 'string' && v.length >= min && v.length <= max;
  const validSession = value => boundedString(value, 8, 128) && SESSION_RE.test(value);
  const validRequestId = value => boundedString(value, 1, 64) && REQUEST_RE.test(value);

  function validEvent(event) {
    if (!plain(event) || typeof event.type !== 'string') return false;
    switch (event.type) {
      case 'mouse_move':
        return exactKeys(event, ['type', 'x', 'y']) && Number.isFinite(event.x) && Number.isFinite(event.y) && event.x >= 0 && event.x <= 1 && event.y >= 0 && event.y <= 1;
      case 'mouse_button':
        return exactKeys(event, ['type', 'button', 'down']) && ['left', 'right', 'middle'].includes(event.button) && typeof event.down === 'boolean';
      case 'wheel':
        return exactKeys(event, ['type', 'delta']) && Number.isInteger(event.delta) && event.delta !== 0 && Math.abs(event.delta) <= 1200;
      case 'key':
        return exactKeys(event, ['type', 'code', 'down']) && typeof event.code === 'string' && KEY_RE.test(event.code) && typeof event.down === 'boolean';
      default:
        return false;
    }
  }

  function validRequest(message) {
    if (!exactKeys(message, ['source', 'type', 'requestId', 'payload']) || message.source !== PAGE_SOURCE || !validRequestId(message.requestId) || !plain(message.payload)) return false;
    const p = message.payload;
    switch (message.type) {
      case 'STATUS':
        return exactKeys(p, []);
      case 'REQUEST_CONTROL':
        return exactKeys(p, ['sessionId', 'teacherName', 'leaseSeconds']) && validSession(p.sessionId) && boundedString(p.teacherName, 1, 80) && p.teacherName.trim().length > 0 && Number.isInteger(p.leaseSeconds) && p.leaseSeconds >= 15 && p.leaseSeconds <= 300;
      case 'INPUT':
        return exactKeys(p, ['sessionId', 'event']) && validSession(p.sessionId) && validEvent(p.event);
      case 'REVOKE':
        return exactKeys(p, ['sessionId', 'reason']) && validSession(p.sessionId) && boundedString(p.reason, 1, 80);
      default:
        return false;
    }
  }

  function respond(type, requestId, payload) {
    const message = { source: EXT_SOURCE, type, requestId: requestId ?? null, payload };
    if (bytes(message) <= MAX_BYTES) window.postMessage(message, location.origin);
  }

  function connect() {
    if (port) return port;
    try {
      port = chrome.runtime.connect({ name: 'ti-classroom-control' });
      port.onMessage.addListener(message => {
        if (!plain(message) || message.source !== EXT_SOURCE || typeof message.type !== 'string' || !(message.requestId === null || validRequestId(message.requestId)) || !plain(message.payload) || bytes(message) > MAX_BYTES) return;
        window.postMessage(message, location.origin);
      });
      port.onDisconnect.addListener(() => {
        port = null;
      });
      return port;
    } catch (_) {
      port = null;
      return null;
    }
  }

  window.addEventListener('message', event => {
    if (event.source !== window || event.origin !== location.origin) return;
    const message = event.data;
    if (!plain(message) || bytes(message) > MAX_BYTES) return;
    if (!validRequest(message)) {
      const id = plain(message) && validRequestId(message.requestId) ? message.requestId : null;
      respond('ERROR', id, { code: 'INVALID_MESSAGE', message: 'Solicitação inválida.' });
      return;
    }
    const activePort = connect();
    if (!activePort) {
      respond('ERROR', message.requestId, { code: 'EXTENSION_UNAVAILABLE', message: 'Ponte da extensão indisponível.' });
      return;
    }
    try {
      activePort.postMessage(message);
    } catch (_) {
      port = null;
      respond('ERROR', message.requestId, { code: 'EXTENSION_UNAVAILABLE', message: 'Ponte da extensão indisponível.' });
    }
  }, false);
})();
