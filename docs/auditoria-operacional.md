# Auditoria de partida · 15/12/2026
> Registro histórico anterior à decisão React/Node/MySQL. Para o plano atual, veja [Arquitetura](react-node-mysql.md). Não retomar os ramos WordPress.

## Estado conferido antes da alteração
- Main pública: `3fe505bddbf5b4c26af99ae0675934463d382aca`, árvore `cf25baab`. HTML recebido da raiz Hostinger: SHA-256 `4206d8545fddf7f280b3ffc953fd3c0686a90a85741a5703e705528aa9137082`, igual ao index do commit. Capturas v0.3 verificadas antes continuam evidência desta árvore. [Relatório da v0.3](next-level-v03.md).
- Main de preview tem 69 arquivos no ponto inicial, incluindo HTML gerado, fixtures, mídia licenciada, DS CSS/fontes locais, JavaScript estático, build Python e CI Playwright. A busca usa o catálogo demonstrativo, não um banco. Cadastro público, autenticação, newsletter e anúncios reais não são oferecidos.
- A pesquisa nos ramos identificou WordPress separado do estático. `foundation/editorial-slice`: fluxo editorial local, API de listagem/rascunho autenticado e integração HTML/RSS; `design/next-level-v01`: renderer inicial, fora de produção; `retro-lab/project-history`: histórico/links; `cms/review-facts`: validação de nota e plataforma; `cms/editorial-focal-point`: mídia no WP local. São bases a integrar no mesmo renderer, não cinco sistemas em produção.
- A ausência pública do WordPress não prova configuração do MySQL. Não houve autenticação no hPanel nem teste de conexão pública. Não adotar banco alternativo, fallback de memória, configuração global ou banco compartilhado com o eCalculo.
- Escopo de segurança deste ciclo: HTML gerado com escaping, links locais restritos, sem novas rotas de escrita ou segredos; auditoria estática e CI cobrem rotas, DS, marca, viewport e cenário editorial. Endpoints WP não foram certificados para exposição pública; teste de cron, upload, segurança e restauração ficam na etapa de homologação protegida.

## Recuperação
A referência e capturas permanecem como evidências fora do deploy. As páginas estáticas e o CMS não compartilham root por padrão. Restauração editorial exige snapshot pareado e validação em staging segregado; para esta prévia sem banco basta reverter o merge publicado. Não misturar autoria de demonstração, conteúdo aprovado, publicação técnica e lançamento.
