# Verificação visual

- Home `/`: carregou com o shell Labs, gradientes, efeitos tilt, barra superior e novas âncoras de HTML Games e Trilhas.
- `/labs/VisualLabs/VisualHTML.html`: HTML servido e renderizado com controles interativos.
- `/labs/Games/GameCyberDragon.html`: jogo HTML servido e renderizado com tela inicial e controles.
- `/labs/trilhasb/cover.html`: primeiro HTML da trilha SpringBoot servido e renderizado com a arte da apresentação.
- Não foram alterados os tokens, animações, aurora, scanlines, vignette ou o comportamento de tilt herdado do portal.
A comparação direta confirmou que `client/src/index.css` é idêntico ao `src/styles.css` original do portal. Os invariantes `.aurora`, `.scanlines`, `.vignette`, `@keyframes drift`, `.article-card` e `onMouseMove` permanecem presentes. A verificação completa encontrou 17 HTMLs em VisualLabs, 5 jogos HTML e 12 módulos SpringBoot; o teste de integridade também confirmou todos os links dos catálogos e as âncoras novas do cabeçalho.
