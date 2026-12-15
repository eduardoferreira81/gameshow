# Ativação segura: Node.js e MySQL na Hostinger

**Status:** pré-requisitos documentados; não verificados na conta. O proprietário
informou que o MySQL foi criado. Não há prova de conexão, nome de plano/slot,
margem de RAM ou permissões. A prévia estática atual continua intacta.

1. Em hPanel, verificar **Node.js Web App** e uma vaga no plano, sem upgrade.
   A documentação atual descreve Web/Cloud com vaga, Node 24 selecionável,
   um processo por site, recursos compartilhados e 120 s por requisição.
   Não dependa de portas de ingresso próprias, WebSocket entrante, Docker,
   Redis ou workers permanentes.
2. Criar/validar separadamente a variante de homologação em HTTPS, usar
   inicialização `npm start` / `server/index.mjs`, Node 24 e porta atribuída.
   Evitar substituição in-place do root atual. Confirmar limites do plano,
   path de implantação, proteção de acesso, versão servida e rollback.
3. O painel WordPress não configura as variáveis do Node. No painel do
   aplicativo Node, preencher em runtime `GAMESHOW_MODE=editorial`,
   `GAMESHOW_DB_HOST`, `GAMESHOW_DB_PORT` (se diferente de 3306),
   `GAMESHOW_DB_NAME`, `GAMESHOW_DB_USER` e `GAMESHOW_DB_PASSWORD`.
   O guia do mesmo plano cita `127.0.0.1`; conferir o painel real. Nunca
   transferir senhas por texto, Git ou relatório. Usuário dedicado e menor
   privilégio necessário; não reutilizar credenciais ou dados de outro site.
4. Fazer backup e testar restauração de forma segregada. Aplicar migration
   `cms/migrations/001-editorial.sql` por usuário autorizado antes da
   inicialização editorial. Não execute operações destrutivas no banco criado
   pelo proprietário. Confirme que o startup falha de modo explícito sem
   configuração/conexão, sem fallback em memória e sem expor segredos.
5. `hbuilds/` e `public_html` são administrados pela implantação. Não guardar
   uploads neles. Manter upload desativado até testar diretório exclusivo
   protegido fora dessas árvores, persistência após restart/redeploy/rollback,
   quota e backup pareado com banco. Agendamento futuro via cron gerenciado.
6. Verificar SSR, Header do commit/artifact, noindex, temas, links e isolamento
   antes de promover. Testar backup/restauração e rollback do app na prévia
   separada. Rollback do código não reverte DB, arquivos ou variáveis; manter
   migrações compatíveis e backup independente. Não habilitar escrita pública,
   coleta, anúncios, divulgação ou indexação editorial nesta etapa.

Fontes oficiais: [deploy Node.js](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/),
[limites](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/),
[versões Node](https://www.hostinger.com/support/how-to-select-the-node-js-version-for-your-application/),
[conexão MySQL no mesmo plano](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/),
[variáveis de ambiente](https://www.hostinger.com/support/how-to-edit-or-add-environment-variables-after-deployment/),
[cron](https://www.hostinger.com/support/how-to-run-cron-jobs-for-node-js-websites-at-hostinger/) e
[rollback](https://www.hostinger.com/support/how-to-redeploy-a-node-js-application/).
