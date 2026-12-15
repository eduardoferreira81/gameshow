# Visual Excellence · auditoria e primeiro ciclo

**Base:** commit `d68ba153ad3055546fc0621879c2c4b685efc808`.
Antes de editar, a auditoria abriu as 45 rotas públicas distintas
descobertas no SSR. Redirecionamentos históricos são verificados à parte,
e endpoints de dados/diagnóstico não são páginas do Design System.
Capturas em desktop 1440, tablet 768 e mobile 390, claro/escuro.

- **Hostinger:** 96 combinações capturadas com 200/SSR e noindex,
  abrangendo as 45 rotas. Das demais, 140 responderam 429 no ambiente
  de auditoria e 34 tiveram falha do navegador/tempo de espera.
  Conclusões sobre as combinações faltantes não são evidência de produção.
- **Reprodução local do mesmo commit:** 270/270 combinações, sem overflow
  horizontal nessa matriz. Isso permite comparar os componentes em todas
  as rotas sem repetir carga pesada na hospedagem.
- **Escopo observado:** Home; seções de notícias, reviews, análises,
  guias, lançamentos, Retro Lab, hardware e Redação; matérias
  demonstrativas, projeto do Retro Lab e perfis; busca; catálogo de DS
  e créditos; biblioteca, fichas e matérias de consoles.

| Impacto | Evidência anterior | Primeiro ciclo |
| --- | --- | --- |
| Alto: clique reduzido | Nos cards de review na listagem, a geometria do link da manchete ocupava cerca de 4% do card; os de notícia variavam de 4% a 11%. A faixa lateral já tinha link estendido, consoles já tinham link próprio. | Uma superfície inteligente só estende o único link primário do card. Variantes conservam proporções e semântica, com foco no contorno, recorte diagonal e movimento controlado. Consoles mantêm CTA secundário independente. |
| Alto: percurso para Consoles | A aba não existia na navegação; uma prateleira extensa acrescentava três cards à home. | Link no menu desktop, mobile e rodapé; prateleira retirada. Filtros e URLs preservados. |
| Médio: filtros convencionais | Cinco selects do navegador no catálogo; funcionalidade GET já existia. | Combobox compartilhado e progressivo; mantém select subjacente, valores e envio GET sem JS. Navegação por teclado, toque, Escape, clique fora e foco. |
| Médio: navegação sem contexto | “Ver mais” repetido. Página de review curta deixava o rodapé suspenso no meio da tela. | Nome acessível nomeia a seção; breadcrumb nas páginas internas; rodapé ao fim da janela quando o conteúdo for curto. |
| Médio: cobertura de componentes | Catálogo de DS tinha dois botões, sem variantes de estados ou filtros. | Bancada SSR com ações, estados e filtro interativo. Outros estados e variantes editoriais continuam no roadmap. |
| Médio: codinome tratado como marca | Marca gráfica espalhada nos moldes e título global. | Na saída SSR, assinatura tipográfica e texto institucional centralizados sem logo. Snapshots históricos de rollback não foram reescritos. |
| Médio: descrição de imagem | Fotos ilustrativas em figuras de matéria usavam alt vazio, como as miniaturas decorativas. | As figuras conhecidas ganham descrição correspondente ao manifesto. Miniaturas com título contíguo permanecem decorativas. |
| Pendente: densidade e dados | Retro Lab, guias e notícias ainda reutilizam estruturas genéricas; figuras e artigos demonstrativos não equivalem a conteúdo editorial rico. | Sem inserir material fictício como factual. Próximo ciclo cria composições específicas. |

## Testes e próximos passos

O navegador testa home nos oito breakpoints (360, 390, 430, 768, 1024,
1280, 1440, 1920), dois temas, interação por teclado, ausência de
overflow, geometria original do herói e preferências. Os testes de
interações verificam o alvo real sobre as imagens de cinco variantes,
tecla Enter para navegar, foco visível e fallback dos filtros sem JS.
O teste de catálogo preserva alfa real e navegação GET. A CI mantém
MySQL real descartável, permissões, SSR e noindex.

Core Web Vitals reais (inclusive INP), leitor de tela físico,
Safari, e refinamento visual de todas as páginas não estão homologados.
O catálogo e a homepage continuam marcados como prévia sem indexação.


## Segundo ciclo: aberturas por editoria

As três capturas anteriores ao patch foram feitas na Hostinger (Notícias,
Reviews e Retro Lab). Elas mostraram um selo de homologação repetido após
o breadcrumb, dois reviews deslocados numa grade de três colunas e, no
Retro Lab, um botão que levava à página já aberta seguido de quatro avisos
idênticos. A faixa global de homologação e o noindex foram preservados.

- Notícias: hierarquia de entrada com destaque e trilha secundária;
  Análises, Guias, Hardware e Lançamentos usam variantes do mesmo padrão.
- Reviews: dois cartões com fotografia valorizada, nota circular e
  plataformas; visual compacto em telefone.
- Retro Lab: uma abertura com a mesma fotografia creditada de Saturn,
  navegação para quatro áreas e estado honesto de catálogo não publicado.
  Os quatro IDs de âncora e o artigo de demonstração foram preservados.

O CSS permanece no Design System, com validação de tokens em CI. O mesmo
componente de cabeçalho serve a lista de notícias do CMS, sem alterar
fluxos, conteúdo, autorização ou consultas da base. O artigo completo
e o padrão de resenhas internas não fazem parte deste ciclo.


## Terceiro ciclo: páginas internas

Capturas de produção mostraram o breadcrumb e a identificação de homologação
repetidos na primeira dobra. Nota, título e mídia se empilhavam sem uma unidade
editorial. A nova composição apresenta uma só trilha, título, resumo, marcação
de seção, autoria real onde existe e mídia creditada. Reviews integram a nota
demonstrativa ao cabeçalho; guias preservam autoria e acesso à editoria.
A coluna de leitura fica limitada à medida legível e o link relacionado usa
uma coluna própria em telas amplas. Nenhuma nota, artigo ou fonte fictícia foi
promovida a conteúdo real; os destinos existentes foram mantidos. O SSR da
notícia do CMS utiliza a mesma composição e mantém as regras de publicação.
