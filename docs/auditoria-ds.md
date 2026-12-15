# Aceitação do Design System e Design Lab

A meta é [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). Lint, axe e capturas não certificam conformidade. Para cada execução, registrar commit, rota, viewport CSS, navegador, tema, preferência de movimento, interação, resultado observado e link da evidência. Não preencher cenários não executados como aprovados.

## Verificações de fonte

`python3 scripts/verify-design-system.py` verifica camadas canônicas na ordem de cascata, stylesheet do tema restrito aos metadados, duplicação/links do catálogo, noindex, idioma e ausência de estilos inline no código autoral do tema. A busca heurística de literais hex e funções de cor em declarações CSS não é um parser CSS completo nem detecta todas as cores nomeadas. Permitir constantes de geometria em media queries não permite cores literais fora das camadas de tokens/temas. O checker não examina HTML gerado por plugins ou conteúdo dinâmico; inspecione também as rotas servidas. Noindex não equivale a proteção de acesso: o diretório `tools/` não integra o artefato de produção.

## Matriz mínima de navegador

| Cenário | Evidência e critério |
|---|---|
| Homepage, artigo, arquivo e Retro Lab; catálogo em todos os temas | Capturas reais em 320, 390, 768 e 1440 px; sem overflow horizontal do documento. Conteúdo longo, chips, cards, filtros e menus não cortam texto ou controles. No teste de texto a 200% não há perda funcional; em 320 CSS px confira reflow (1.4.4, 1.4.10). |
| Componentes em padrão, hover, foco, ativo, desabilitado, carregamento, vazio e erro, quando aplicáveis | Catálogo mostra estados documentados sem duplicar CSS. Capturar ao menos estados inicial e foco; teclado real, não só simulação visual. Elementos ativos têm nome e função corretos; feedback não depende exclusivamente de cor (1.4.1, 4.1.2, 4.1.3). |
| Controle por teclado | Tab/Shift+Tab, Enter/Espaço, Escape quando aplicável; skip link move o foco ao conteúdo, ordem respeita leitura, nenhum aprisionamento. Foco visível e não inteiramente oculto por topo fixo, banners ou reserva de anúncio (2.1.1, 2.1.2, 2.4.3, 2.4.7 e 2.4.11). |
| Contraste e hit area | Medir cores computadas em todos os temas/estados, inclusive texto sobre arte e gradações: 4,5:1 para texto normal, 3:1 para texto grande; 3:1 para ícones/contornos necessários e estados visuais conforme 1.4.11. Medir alvos 24×24 CSS px ou documentar exceção de 2.5.8; não confundir espaçamento visual com área clicável. |
| Interação e preferências | `prefers-reduced-motion`, zoom, espaçamento de texto 1.4.12, forced-colors como teste adicional; tema aplicado a cores efetivas e navegação íntegra com JavaScript indisponível onde não indispensável. Conferir nomes, regiões, títulos e anúncios de estado com NVDA/Firefox ou VoiceOver/Safari em sessão manual. |
| Reserva de anúncios | Espaço esperado por breakpoint, sem ocultar conteúdo nem foco. Com consentimento/no ads/loading alternando, medir deslocamento de layout e documentar o valor e o contexto; evitar anúncios reais neste ensaio. |

Use axe-core em cada rota e tema para uma triagem adicional; registre regras acionadas e falsos positivos justificados. Não substitui medição efetiva de contraste de fundos complexos, julgamento de alternativa textual, ordem de foco, leitor de tela ou zoom real. O catálogo não substitui as rotas de produto.

## Estado da evidência

O lint verifica estrutura de fonte. As linhas da matriz permanecem pendentes até haver execução de navegador e medições anexadas por commit. Quando um resultado for apenas Chromium emulado, não o apresente como validação Safari, Firefox, hardware móvel ou tecnologia assistiva real.
