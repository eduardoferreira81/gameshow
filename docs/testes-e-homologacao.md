# Testes e homologação inicial
Em 14/12/2026 (Brasília), a fatia foi executada em WordPress 7.2, PHP 8.4.27, MariaDB 11.8.9 em TCP loopback e Chrome Headless Shell 143.0.7499.192. Nenhum CMS, banco ou website da conta Hostinger foi modificado.

| Teste executado | Resultado observado |
| --- | --- |
| Lint PHP, validação shell/JS e `git diff --check` | Sem erros no conjunto de fontes da fatia. |
| REST em WordPress descartável e MariaDB real | Escrita anônima recusada, chave inválida rejeitada, contribuinte gravou somente rascunho, sanitização de conteúdo, repetição mesma chave sem duplicata, carga diferente retornou 409, post protegido excluído da consulta pública. |
| HTTP com credencial de aplicação descartável | Rascunho não saiu na capa nem no RSS; mudança de estado no CMS tornou a matéria visível nas duas rotas, sem rebuild ou deploy; retorno a rascunho removeu da capa. |
| Chromium 1440×1024 e 390×844 | Duas jornadas verificaram CSS carregado, idioma PT-BR, teclado, ausência de rolagem horizontal, artigo, catálogo, busca e filtros. Axe não encontrou violações na capa nos dois tamanhos, dentro do perfil WCAG A/AA configurado; isso não equivale a conformidade de todas as páginas. |
| Proteção contra indexação da prévia | Resposta local com `X-Robots-Tag: noindex, nofollow`. Nenhum site foi divulgado ou submetido a buscadores. |

Diagnóstico: a primeira captura renderizou HTML sem CSS porque `siteurl` local apontava para caminho incorreto. Corrigido no ambiente descartável e transformado em asserção de estilo computado. As imagens de evidência posteriores são do navegador real. A auditoria concorrencial é documental, sem inventar Lighthouse ou conformidade WCAG de terceiros.

## Repetir
1. Instale WordPress suportado com MySQL/MariaDB descartável, acesso HTTP loopback, WP-CLI e PHP com módulos recomendados pelo WordPress. Ajuste `home` e `siteurl` para o mesmo endereço de loopback, configure idioma PT-BR, `WP_ENVIRONMENT_TYPE=local` e `blog_public=0`. Use e-mail fictício e desative envio de e-mails apenas na instância de QA. Não execute contra produção.
2. Copie/simbolize os três diretórios de plugins e tema deste repositório conforme o README, ative-os e atualize os links permanentes.
3. Use `GAMESHOW_DISPOSABLE_DB=yes wp eval-file wp-content/plugins/gs-editorial-core/tests/smoke.php --skip-themes` a partir da instalação descartável. Rode o seed com `GAMESHOW_DISPOSABLE_DB=yes wp eval-file <repo>/scripts/seed-demo.php`.
4. Execute `GAMESHOW_TEST_URL=http://127.0.0.1:43318 GAMESHOW_DISPOSABLE_DB=yes bash scripts/smoke-publication.sh`, com WP-CLI configurado para **a mesma instalação descartável**. O script cria e remove sua própria conta e matéria fictícias.
5. `npm ci --ignore-scripts` instala apenas dependências de testes. `GAMESHOW_TEST_URL=http://127.0.0.1:43318 CHROME_EXECUTABLE=/caminho/chrome npm run test:preview`. Defina `GAMESHOW_CAPTURE_DIR` para guardar as duas imagens. Preferir browser com sandbox quando o executor permitir (`GAMESHOW_SANDBOX_BROWSER=yes`), sem mudar nenhuma proteção do host.

## Não homologado
Acessibilidade integral e zoom, hardware móvel real, Lighthouse/CWV, desempenho sob carga, cron no hPanel, cache e invalidação no plano atual, upload seguro, restauração hospedada DB+mídia, revisão/versões por toda a redação, security review de produção, News Sitemap e distribuição. Ver os gates de [hospedagem](arquitetura-cms.md) e [SEO](seo.md).
