# Persistência editorial: leitura publicada

A primeira fatia de `ArticleRepository` unifica a consulta de matérias públicas. O contrato aceita páginas de 1 a 500 e tamanhos de 1 a 25. Retorna `items`, `total` e `pages`, em ordem decrescente de publicação e ID. Rascunhos, pendências e conteúdo com senha ficam de fora. Uma página além do resultado tem `items` vazio, mas conserva os totais da coleção.

- **WordPressArticleRepository:** implementação de produção via WP_Query, banco MySQL/MariaDB da própria instalação; sem tabela duplicada e sem novo CMS. É o adaptador de `GET /editorial/v1/articles`.
- **MemoryArticleRepository:** dados injetados em memória para QA e protótipos PHP. Não grava em disco, não se torna fallback e não replica dados reais.
- **Escopo:** a criação idempotente de rascunhos, revisão, agendamento, publicação e permissões de escrita continuam no WordPress. Não há contrato de gravação substituível, compartilhamento de bancos entre portais ou homologação da Hostinger nesta etapa.

Teste de paridade, em banco descartável sem matérias:

```sh
GAMESHOW_DISPOSABLE_DB=yes wp eval-file wp-content/plugins/gs-editorial-core/tests/article-repository.php --skip-themes
GAMESHOW_DISPOSABLE_DB=yes wp eval-file wp-content/plugins/gs-editorial-core/tests/smoke.php --skip-themes
```

O primeiro teste alimenta os dois adaptadores com a mesma coleção controlada, confere datas, empates de ordenação, visibilidade, páginas vazias e a rota REST. O segundo protege a criação de rascunhos e o fluxo editorial existente. Ambos passaram com PHP 8.4 e WordPress ligado a MariaDB 11.8.9 em ambiente descartável.

## Escrita de rascunhos

`ArticleDraftWriter::createDraft(ArticleDraft)` recebe um comando interno com autor
positivo, título já tratado, corpo já tratado e identificador. Só cria um rascunho;
não envia para revisão, agenda nem publica. Retorna um ID positivo, ou `null` se a
gravação falhar. O adaptador WordPress grava nas tabelas normais via `wp_insert_post`;
o adaptador em memória grava apenas na instância, para testes descartáveis.

Autenticação, permissões, sanitização, chave de idempotência, bloqueio consultivo do
MySQL/MariaDB e verificação de replay permanecem no endpoint WordPress.
O adaptador em memória não simula nenhuma dessas garantias e não é usado como
fallback em produção. O teste verifica os campos persistidos, estado de rascunho e
ausência na listagem pública; o smoke test existente cobre as regras REST.
