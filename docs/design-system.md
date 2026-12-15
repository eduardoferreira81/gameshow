# Design System · camada editorial provisória

## Auditoria antes da migração
A base `7bf91a7` já tinha capa, matéria, rotas de catálogo/busca, cards, navegação de teclado, publicação e autenticação validadas. O CSS estava centralizado em um único arquivo, porém tinha cores e dimensões literais ao lado dos seletores de página, uma identidade escura provisória e nenhum catálogo de componentes. A migração não substitui rotas, banco, API, conteúdo ou snapshots: isola a pele anterior em `legacy`, consolida valores e introduz uma galeria fora do WordPress. Não há escolha final de marca.

| Camada | Responsabilidade |
| --- | --- |
| `tokens.css` | Valores físicos e tipográficos; primitivos de espaço, dimensão, borda, raio, ângulo, camada, opacidade e movimento. Primitivos `compat-` documentam dimensões herdadas; convergir para a escala menor ao migrar componentes. |
| `themes.css` | Fundos, superfícies, texto, bordas, ação, contraste, foco, categorias, feedback e publicidade. Quatro mapeamentos experimentais, cada um com claro e escuro; pele anterior transitória. |
| `components.css` | Botão, entrada, seleção, navegação, badge/rating, cards, títulos, conteúdo editorial, alertas, estados, tabela, diálogo e recortes. Componentes usam papéis, não uma cor de página. |
| `layouts.css` | Composições, contêineres, grades, layouts por direção e compatibilidade WordPress. Somente larguras canônicas de 740 e 440 px nas `@media`; CSS não resolve tokens `var()` em condições de media query. |
| `theme.js` | Seleção persistente, só escolhas autorizadas; sistema por padrão; executado antes do CSS sem script inline. |

## Quatro propostas para comparação
Mesmo texto, formatos e reserva de anúncio; as diferenças são de composição, não só de cor.

| Direção | Paleta, tipografia e composição | Por que escolher |
| --- | --- | --- |
| Capa de banca | Papel creme e ferrugem; escuro café e coral; manchete serifada, regra de revista, chamada recortada e arte inclinada. | Comunica revista brasileira desde a primeira dobra; configuração mais equilibrada para a capa geral. |
| Banco de testes | Azul aço e cobre, claro frio e escuro petróleo; sans, metadados monoespaçados, capa compacta, grades e ficha lateral. | Melhora leitura de especificações e a força das evidências técnicas sem depender de hero gigante. |
| Videoteca de bairro | Papel esverdeado e madeira; escuro musgo; título monoespaçado, miniatura oval, montagem de fichário com lista vertical e arte à esquerda no desktop. | Dá peso ao arquivo, coleções e preservação; especialmente interessante pro Retro Lab. |
| Pavilhão independente | Malva e azul, com claro lilás seco e escuro berinjela; cartaz em sobreposição no desktop e cards escalonados. | Mais energético para Indies e especiais; precisa cuidado para manter matérias longas confortáveis. |

Estudo de fontes e limites: [referências visuais](referencias-visuais.md). Todas são explorações, nenhuma é uma marca aprovada. A recomendação inicial é **Capa de banca** para o portal e os padrões de fichas do **Banco de testes** como variante controlada, não uma segunda identidade.

## Catálogo, uso e migração
Sirva a raiz do checkout somente em loopback: `python -m http.server 8181 --bind 127.0.0.1`. Abra `http://127.0.0.1:8181/tools/design-lab/`. A versão interna não exige Node, WordPress ou DB. Escolha proposta, capa/matéria/componentes e modo sistema/claro/escuro. Não copiar `tools/` para a Hostinger.

O catálogo prova controles e estados equivalentes, inclusive anúncios preenchido/vazio/inativo, abas, diálogo, carrossel, cards de jogo/persona/guia/projeto e avisos. Exemplos são simulações locais, não recursos já ligados ao CMS. Trilhas de navegação, cards e artigos já usam composições reutilizáveis no Lab; o tema WordPress continua em migração incremental, sem modificar markup de terceiros sem revisão. A ligação com CMS de publicidade, biblioteca de mídia, painel neutro reutilizável, política de ícones e estados para todos os conteúdos ainda são trabalho futuro.

**Use:** escolha tokens de ação/contraste, componentes e variantes documentadas. **Não use:** estilo inline, cor literal em card, regra de espaçamento por artigo, cópia de CSS para o painel ou hero exclusivo por editoria. Afastamentos futuros de mídia incorporada devem ser isolados e auditados. Veja [auditoria](auditoria-ds.md) e [registro dos testes](testes-design-lab.md).
