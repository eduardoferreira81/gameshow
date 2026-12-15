# Biblioteca de consoles: persistência normalizada (fatia 004)

A migração aditiva cria fabricantes, gerações, regiões, fontes, consoles,
modelos, especificações por modelo e slots de imagens. Chaves compostas
impedem misturar sites. Especificações têm unidade, tipo numérico ou textual,
grau de confiança e fonte; a mesma especificação pode ter mais de uma fonte
sem sobrescrever divergências. Uma data parcial deve carregar sua precisão e
não ser exibida como data completa. A marca de alfa só deve ser gravada após
inspecionar o arquivo; não substitui essa inspeção.

`createConsoleLibrary(pool, {siteId})` oferece `list(filtros)` com contagem e
paginação e `get(slug)` com modelos, especificações e imagens aprovadas na
verificação de alfa. O serviço público é só leitura e omite consoles não
publicados. A relação editorial existente continua em 003: ainda não foi
ligada por FK ao catálogo novo para não invalidar a migração e a compatibilidade
com o catálogo anterior. A integração de rota deve validar IDs e combinar as
duas consultas, sem retornar rascunhos.

Esta fatia não instala dados no ambiente publicado, não monta rotas públicas,
não habilita administração e não inclui jogos, acessórios, revisões ou vendas.
O teste usa dados isolados de referência Saturn e não publica nem atesta licença
do arquivo demonstrativo. O schema e o serviço foram testados em MariaDB local;
a Hostinger ainda não foi validada.

## Fluxo editorial interno de identidade

A migração aditiva 005 registra a revisão e a autoria de cada operação de identidade, sem alterar a migração 004. Não é um histórico de cópias integrais dos campos. O serviço `createConsoleEditorial(pool, {siteId})` é interno e sem rotas; cada operação exige sessão existente da instalação. O formulário usa `options(token)` para opções do mesmo tenant e `get(token, slug)` para campos, estado e revisão.

- Editor/admin: cria rascunho com slug fixo; altera somente rascunhos e envia à revisão.
- Publisher/admin: devolve para rascunho, publica quando não for o responsável pelo último envio ou arquiva o que estiver publicado.
- Campos de criação obrigatórios: `manufacturerSlug`, `name`, `kind`, `summary`. Opcionais: `generationSlug`, `firstReleaseYear`, `history` (aceitam `null`). Atualização usa subconjunto desses campos. Conteúdo de resumo e histórico é texto simples.
- Operações após criação recebem a revisão correspondente ao formulário; uma edição concorrente exige recarregamento. Console anterior à migração inicia na revisão zero. Estado `in_review` é editorial e permanece invisível na leitura pública como rascunho.
- Depois de publicar ou arquivar, a leitura SQL reflete o estado sem reiniciar. Edição de publicado, restauração de arquivado, painel/API de escrita, snapshots, modelos, fichas técnicas e imagens não fazem parte deste incremento. Nenhuma mudança na Hostinger foi testada ou realizada por este serviço.

### Fontes da ficha (homologação do CMS)

A migração 007 vincula referências normalizadas à ficha. O editor registra
título, publicador, categoria, URL HTTPS, data real de consulta e página
opcional. A inclusão ocorre apenas no rascunho, usa a revisão da ficha e
gera um evento de edição; a outra conta revisa as fontes antes de publicar.
O SSR da ficha inclui as referências apenas quando a ficha está publicada.
O cadastro não consulta URLs nem comprova por si só a autoridade da fonte.
A migração 008 registra inclusão, correção e desvinculação a partir da revisão
da ficha. A correção cria uma nova fonte sem sobrescrever a anterior; o
histórico preserva referências, páginas e o autor da revisão. O painel exibe
as últimas 12 mudanças; nenhuma revisão é exposta no SSR público. O próximo
recorte é editar dados estruturados e mídia licenciada. Painel não publicado.

### Primeira entrega conjunta de mídia e dados técnicos

No rascunho, o painel permite vincular **uma imagem principal** do acervo
existente, já creditada, cujo WebP passa por verificação de formato, canal
alfa, dimensões e SHA-256. O editor informa texto alternativo e a data da
consulta; nenhum arquivo externo é baixado. O vínculo não substitui uma
imagem existente. Para uma especificação, o editor informa modelo, fonte
vinculada e grau de certeza. Números exigem unidade e data; a indicação
«Oficial» exige uma referência cadastrada como fabricante. Fontes usadas
em especificações não podem ser desvinculadas até existir revisão desses
dados no painel.

O revisor vê mídia e especificações, mas não os altera. Depois da publicação
autorizada, a ficha renderizada exibe a imagem com crédito e os dados com
modelo e fonte. Upload, substituição e remoção de mídia, edição/remoção de
especificações e operação na Hostinger ainda não foram liberados.
