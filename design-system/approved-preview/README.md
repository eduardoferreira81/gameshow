# Gameshow — fonte da prévia editorial

Origem: projeto Gameshow — Prévia editorial, revisão Git
`1f15bc9ba0681e805a67c2bd365a49568eab8293`.
O endereço compartilhado usa o parâmetro `review=41`. A revisão foi obtida do
último commit disponível no repositório da prévia.

Os arquivos deste diretório preservam o código do sistema visual e a base
incorporada da prévia. O servidor usa o pacote compactado
`preview/full-preview.html.gz`, combinado com os dados públicos do CMS por
`server/full-preview.mjs` e `server/approved-home.mjs`.

Para reconstruir o pacote, execute na raiz do projeto com Node 24:

```sh
node design-system/approved-preview/build-preview.cjs /tmp/gameshow-preview.html
gzip -n -c /tmp/gameshow-preview.html > preview/full-preview.html.gz
npm test
```

As fotos de consoles foram extraídas dos recursos da prévia. Os créditos e
links constam nos registros de catálogo e no próprio pacote da prévia.
Para incluir os novos registros em um banco existente, use a ação de importação
do catálogo no CMS. A importação preserva registros existentes.
