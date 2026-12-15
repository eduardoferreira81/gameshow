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

## Homologação isolada autorizada em 15/12/2026

O proprietário confirmou cinco vagas livres de Node.js Web App no plano. Isto não equivale a uma reserva nem a um deploy confirmado. O site atual segue como ponto de recuperação; não modificar o WordPress, o document root, o DNS, nem o auto-deploy de main.

1. Em uma nova vaga, crie uma Web App Node.js 24 com subdomínio gratuito distinto. Importe a revisão aprovada do PR #12 (não a main estática), raiz do projeto como diretório de trabalho, `npm ci`, `npm run build`, entrada `server/index.mjs` ou `npm start`, conforme os controles efetivamente oferecidos pelo hPanel. Registre o ID do build, a revisão que a plataforma clonou e o URL.
2. Inicie com `NODE_ENV=production`, `GAMESHOW_MODE=preview`, `GAMESHOW_REVISION=<SHA integral que o build clonou>`. Use a porta injetada pelo serviço. Não copie variáveis da instalação WordPress. `/healthz` é liveness; o SHA configurado é etiqueta, não evidência independente do commit. Compare com o ID e a revisão do build no hPanel. Execute `node scripts/smoke-hostinger.mjs <URL https> <SHA integral> preview`.
3. Inspecione o banco previamente criado sem imprimir credenciais. Para homologação com escrita futura só use dados fictícios em banco/schema isolado. Antes de aplicar a migração editorial aditiva, capture backup e confira tabelas/escopo do usuário MySQL. A migração de autenticação é testada separadamente; não habilita rotas. Insira as chaves `GAMESHOW_DB_HOST`, `GAMESHOW_DB_PORT`, `GAMESHOW_DB_NAME`, `GAMESHOW_DB_USER` e `GAMESHOW_DB_PASSWORD` na aplicação Node, nunca no Git. Use a porta/host da instalação; não habilite acesso remoto nem relaxe verificação TLS para contornar falhas.
4. Só inicie `GAMESHOW_MODE=editorial` depois de validar conexão, escopo e esquema. O servidor para sem esquema/banco, sem fallback volátil. Após reinício, repita o smoke em modo `editorial` e confira a API e a renderização de uma matéria fictícia preparada no banco isolado. Cache atual deliberadamente `no-store`; SEO permanece fechado, com `noindex`. Registre logs sanitizados de build/startup, resultado e instante do reinício. Teste rollback do aplicativo nessa mesma vaga, com configuração e esquema compatíveis, e repita o smoke. Não confunda rollback de código com restauração de banco.
5. Uploads seguem desativados. Antes da ativação, confirme diretório privado gravável fora de `public_html` e `hbuilds`; com arquivo de teste verifique persistência após reinício, redeploy e rollback, cotas, backup e restauração. Não validar enviando arquivo para o site antigo.

### Transição de domínio (preparação, não execução)

- Inventarie URLs públicas e seus status atuais. Preserve rotas canônicas, ativos e 301 existentes. Mapeie cada rota alterada e teste status, destino final, metadados, mobile e ambos os temas. Não redirecione tudo para a home.
- Preserve snapshot da publicação antiga, regras de redirect e metadados. Verifique o caminho de domínio que a Hostinger efetivamente suporta antes de anunciar que o subdomínio atual é transferível. Em domínio próprio, preserve registros de correio e verificação. Não substitua a aplicação antiga para simular validação.
- Só prepare a janela de corte após a garantia de volta, passagem do checklist e autorização aplicável ao mecanismo escolhido. Valide HTTPS, rotas e versão em ambos os destinos. Em regressão, retorne à versão/site anteriores, mantendo o banco antigo intacto. O lançamento editorial e a indexação não fazem parte dessa transição técnica.

### Erro de execução: app did not call listen()

O preset de servidor é **Other / Outro**, com Node 24, raiz `./` e entrada
`server/index.mjs`. Deixe a saída vazia: o preset React exige uma pasta
estática que não inicia o servidor. O novo entrypoint inicia mesmo se o
runtime importar o módulo a partir de um carregador. Testes que não
precisam de escuta importam `server/app.mjs`. A CI testa a entrada
por importação e verifica `/healthz`, home, redação, `noindex` e admin
fechado. A configuração de homologação continua `GAMESHOW_MODE=preview`,
sem inicialização do MySQL.

### Banco Gameshow dedicado, criado mas vazio

O runtime aceita tanto `GAMESHOW_DB_HOST/PORT/NAME/USER/PASSWORD` como
`MYSQL_HOST/PORT/DATABASE/USER/PASSWORD`. Se os dois nomes de um campo
forem definidos, os valores precisam coincidir. Nenhum valor aparece nos logs.
Mantenha `GAMESHOW_MODE=preview` até validar a conexão e o schema.

Em terminal autorizado no ambiente MySQL (com variáveis já carregadas),
`node scripts/migrate-mysql.mjs` planeja sem alterar tabelas.
Confira o schema selecionado no painel primeiro. Para aplicar ao banco
Gameshow dedicado, defina `GAMESHOW_MIGRATION_CONFIRM` com seu nome exato
e execute `node scripts/migrate-mysql.mjs --apply`. Nunca copie senhas
para comandos, logs, commits ou chat. O executor aplica somente as migrações
001/002 aditivas, mantém hashes, usa lock por schema, impede misturar tabelas
de outro sistema e permite repetir a execução. Não roda durante build ou
bootstrap. O acesso administrativo continua desabilitado na entrada pública.

O deploy estático/preview não prova acesso ao banco da Hostinger. Não mude para
modo editorial sem testar a conexão real local ao host, confirmar escopo e
backup, e reproduzir o smoke com um registro de homologação claramente
identificado. Nenhuma operação deve tocar bancos de outros sites.

A migração 003 cria a relação entre consoles e matérias. Quem já aplicou 001 e
002 deve executar o mesmo plano antes de aplicar a terceira. Quem ainda tem
o schema vazio receberá as três em ordem. Em `editorial`, a checagem de startup
inclui essa tabela e não substitui o índice vinculável por conteúdo de exemplo.
Em `preview`, nada consulta ou altera o banco e a área de autenticação pública
continua fechada.

A migração 004 é a primeira fatia normalizada da Console Library 2.0.
A prévia do portal não usa banco. A leitura de catálogo da instância
editorial só troca para SQL com `GAMESHOW_CONSOLE_LIBRARY=mysql`; um
banco vazio não mostrará os dados de exemplo. Não habilite o leitor
antes de migrar, povoar com dados verificados, validar filtros, verificar
backup e finalizar a administração protegida.
