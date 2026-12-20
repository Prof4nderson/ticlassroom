# Extensão Chrome — ponte do TI Classroom

Esta extensão MV3 encaminha somente mensagens estruturadas entre a página do TI Classroom e o host Native Messaging. Ela não contém servidor local, não concede controle por conta própria e não envia input até que o agente Windows mostre um diálogo local e o aluno confirme explicitamente.

## Instalação no Chrome

1. Descompacte/mantenha esta pasta em um caminho fixo e abra `chrome://extensions`.
2. Ative **Modo do desenvolvedor** e escolha **Carregar sem compactação**; selecione a pasta `browser-extension/`.
3. Copie o **ID da extensão** exibido no cartão da extensão. Esse ID será passado ao script de instalação do host Windows. Não use `*` nem outro ID.
4. Instale o host com o script indicado em `../windows-control-agent/README.md` e recarregue a extensão após instalar/remover o host.

A extensão atende somente `https://devops2.professor-anderson.com` e `http://localhost:5173`, e usa a permissão `nativeMessaging`. Não declara `host_permissions` amplas. O app pai precisa enviar envelopes `window.postMessage` conforme o protocolo definido pelo integrador; mensagens inválidas, origens diferentes e payloads acima de 8 KiB são recusados.

## Protocolo da página

O app envia para `window.postMessage` um objeto `{source:'ti-classroom-control', type, requestId, payload}` com `requestId` de 1–64 caracteres ASCII `[A-Za-z0-9_-]`. A resposta usa `{source:'ti-classroom-control-extension', type, requestId, payload}`; notificações assíncronas usam `requestId: null`. O content script aceita apenas `STATUS` com payload `{}`, `REQUEST_CONTROL` com `{sessionId, teacherName, leaseSeconds}`, `INPUT` com `{sessionId, event}` e `REVOKE` com `{sessionId, reason}`. `sessionId` deve ter 8–128 caracteres `[A-Za-z0-9_-]`; `leaseSeconds` é inteiro de 15–300; `teacherName` e `reason` têm até 80 caracteres.

Eventos `INPUT`: `{type:'mouse_move', x, y}` (números finitos 0..1), `{type:'mouse_button', button:'left'|'right'|'middle', down:boolean}`, `{type:'wheel', delta}` (inteiro não zero de -1200..1200) ou `{type:'key', code, down}`. Códigos aceitos incluem `KeyA`–`KeyZ`, `Digit0`–`Digit9`, `F1`–`F12`, `Enter`, `Escape`, `Backspace`, `Tab`, `Space`, setas, `Home`/`End`/`PageUp`/`PageDown`/`Insert`/`Delete`, `ShiftLeft/Right`, `ControlLeft/Right`, `AltLeft/Right`, `CapsLock`, `NumLock` e pontuação comum (`Minus`, `Equal`, `BracketLeft/Right`, `Backslash`, `Semicolon`, `Quote`, `Backquote`, `Comma`, `Period`, `Slash`). Teclas Meta/Windows não são aceitas. O host aplica `x/y` ao monitor principal; compartilhe esse monitor inteiro para controlar com precisão. A extensão responde `STATUS`, `CONTROL_RESULT`, `CONTROL_REVOKED` e `ERROR` em envelopes de extensão.

## Segurança e limites

A página — inclusive qualquer script injetado/XSS na origem permitida — pode tentar enviar solicitações; por isso, a aprovação local no Windows é a fronteira de autorização, não a UI da página. O aluno deve conferir o nome do professor mostrado no prompt: o nome é texto recebido do app e não é uma identidade criptograficamente autenticada por esta ponte. CSP da extensão usa somente scripts próprios; a ponte valida `event.source`, `event.origin`, envelope, campos permitidos, códigos de tecla, coordenadas normalizadas, botões e limites de taxa no host.

O agente só usa `SendInput` para mouse/teclas limitados. Não executa comandos, processos, shell, operações de arquivo solicitadas remotamente, clipboard, captura de tela ou elevação de privilégios. A extensão deve ser instalada junto ao host compilado pelo próprio aluno/administrador local. ZIP do repositório contém fontes e scripts, **não** um executável Windows assinado; uma publicação confiável exige distribuir e assinar a extensão e o executável separadamente.
