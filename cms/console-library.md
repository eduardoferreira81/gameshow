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
