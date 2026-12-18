# Interface editorial

A capa React SSR usa os componentes em design-system/editorial-ui.mjs e
design-system/action.mjs. Os tokens, temas e estilos ficam em
wp-content/themes/gameshow/design-system/editorial-ui.css. O diretório legado
é servido pelo Node como recurso estático e não requer WordPress.

A composição segue a referência visual aprovada pelo proprietário, sem
reutilizar recortes do print. As ilustrações provisórias são vetores originais
já mantidos em `design-system/art`, não capturas dos jogos nem retratos
definitivos da equipe. Só use mídia editorial com licença, crédito e origem
verificados. O nome Gameshow permanece provisório.

O servidor preserva o modo sem índice da prévia. Notícias publicadas no CMS
aparecem na capa quando a conexão editorial está ativa. Os demais blocos usam
exemplos demonstrativos. Os links de exemplo abrem páginas identificadas como
prévia editorial.

## Verificação

- npm run build
- npm test
- npx playwright-core install chromium
- node scripts/test-editorial-ui.mjs

A suíte editorial verifica sete larguras, dois temas, persistência, links,
ausência de transbordamento e acessibilidade automatizada. A CI também verifica
o catálogo de consoles, interações das páginas internas e MySQL isolado.
