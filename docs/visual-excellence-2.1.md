# Visual Excellence 2.1 · auditoria e critérios de entrega

## Estado visto antes da mudança

Em 16/12/2026, a URL pública respondeu HTTP 200 com React SSR e
`X-Robots-Tag: noindex, nofollow, noarchive`. O Chromium registrou home,
catálogo e biblioteca em 390 e 1440 px, claro e escuro. A faixa visível
existia nos três destinos. A identificação era «Projeto editorial» e
os CTAs usavam uma superfície inclinada sem base visual independente.
Na newsletter, as caixas de interação não se sobrepunham nessas medidas;
no desktop havia 8 px de intervalo, mas o plano visual inclinado podia
avançar sobre esse intervalo. Não inferimos sobreposição em todos os
dispositivos a partir da captura de uma única tela.

A orientação do proprietário e a [Limited Run Games](https://limitedrungames.com/)
informam tipografia e sensação de profundidade, não a cópia de recursos,
código, logotipos ou contornos da outra marca. A solução mantém índigo e
verde-lima Next Level. Barlow Condensed 800, já distribuída com a OFL no
projeto, é reservada aos CTAs de destaque e à assinatura provisória.

## O que esta alteração cobre

- `design-system/action.mjs`: links preservam a semântica de navegação;
  comandos usam botão. Se indisponível ou carregando, não há link clicável.
  Variantes: primary, secondary, accent, outline, neutral e danger, com
  estados default, hover, foco, ativo, desabilitado e carregando. Os quatro
  tamanhos preservam altura mínima de 44 px. A superfície e a base
  ficam dentro da caixa do componente; o texto não é inclinado.
- As ações editoriais SSR, filtros e fichas de consoles usam a mesma API.
  O adaptador SSR traduz as ações existentes das fontes estáticas, que
  continuam intocadas para rollback histórico. O catálogo SSR exibe a
  matriz de variantes e tamanhos e os estados; botões de demonstração
  não gravam dados.
- A identificação tipográfica é configurável em `config/portal-identity.json`.
  Gameshow continua codinome, sem novo logotipo. A faixa global não é
  renderizada no SSR; o hero indica demonstração no contexto e as
  avaliações demonstrativas continuam identificadas. `noindex`,
  proteção do CMS e políticas de ambiente não mudam.
- Newsletter: campo e ação em trilhas independentes, com empilhamento no
  mobile; ambos continuam desabilitados, sem envio nem coleta real.

## O que ainda precisa de trabalho na rodada integral

- Migrar controles utilitários e administrativos ao modelo do DS sem
  misturar hierarquia de CTA editorial com botões de produtividade.
  Unificar selects, inputs, avisos, chips e modais, auditar cards de
  jogos/console e variantes editoriais e registrar exceções reais.
- O teste Chromium desta alteração e as verificações direcionadas de
  acessibilidade não equivalem à homologação visual, a leitores de tela
  físicos nem ao WCAG completo. O CMS continua no PR separado.
- Após CI verde no hash exato, preservar a revisão anterior de
  `main`; só considerar o incremento publicado depois de confirmar na
  URL pública o CSS novo, as variantes no SSR, os dois temas, o mobile,
  `noindex`, o modo somente demonstração e o CMS fechado.
