# Referências técnicas — controle remoto Windows

- Chrome Native Messaging: o host nativo é iniciado como processo separado e usa `stdin/stdout`; mensagens são JSON UTF-8 precedidas por um comprimento de 32 bits little-endian. No Windows, o manifesto do host é registrado sob `HKCU\Software\Google\Chrome\NativeMessagingHosts\<host-name>` (ou HKLM) e `allowed_origins` deve conter o ID exato da extensão; curingas não são aceitos. O service worker deve validar origem e conteúdo encaminhados por content scripts, pois content scripts não são confiáveis por si sós.
  Fonte: [Chrome for Developers — Native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging).
- Comunicação entre página e content script usa superfície compartilhada (`window.postMessage`); o conteúdo da mensagem precisa ser validado antes de encaminhar uma ação privilegiada ao host nativo. O service worker pode manter conexão de longa duração para o host.
  Fontes: [Chrome for Developers — Content scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts) e [Message passing](https://developer.chrome.com/docs/extensions/develop/concepts/messaging).
- Win32 `SendInput` sintetiza eventos de teclado/mouse. A API está sujeita à User Interface Privilege Isolation (UIPI): um processo só pode injetar input em processos de nível de integridade igual ou inferior; falhas causadas por UIPI não são necessariamente identificadas pelo retorno/`GetLastError`.
  Fonte: [Microsoft Learn — SendInput](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-sendinput).

Estas restrições orientam um desenho sem listener de rede, com host Native Messaging autorizado a uma única extensão Chrome, consentimento local explícito, protocolo de comandos limitado e sem elevação administrativa.
