# Ativação segura: Node.js e MySQL na Hostinger

**Status:** a prévia React SSR está no ar no [domínio de homologação](https://monumental-mediumorchid-rook-67.hostingersite.com/).
A aplicação Node.js 24 foi verificada por HTTP. O proprietário informou
que o banco dedicado foi criado e está vazio; a conexão e aplicação das
migrações no MySQL da Hostinger ainda não foram verificadas. O painel
administrativo não está habilitado publicamente.

- Preserve `GAMESHOW_MODE=preview` durante a preparação. O banco não é
  consultado nem modificado nesse modo. Use Node 24, preset **Other / Outro**,
  porta atribuída pela Hostinger, entrada `server/index.mjs` e nenhum
  diretório de saída estática. Não reaproveite configuração WordPress.
- Confirme escopo e credenciais no ambiente privado da aplicação, com
  usuário dedicado e menor privilégio. O guia do mesmo plano cita
  `127.0.0.1`; confirme o host da instalação. Não habilite acesso remoto
  nem desative a verificação TLS como atalho.
- Antes da ativação editorial, confirme a revisão implantada, planeje
  o schema com o executor versionado descrito abaixo, faça backup e
  valide a restauração em separado. Não importe scripts avulsos via
  painel: isso contorna o histórico de migrações.
- `hbuilds/` e `public_html` são administrados pela implantação. Não
  grave uploads neles. A ativação de mídia exige diretório privado,
  cotas, persistência após restart/redeploy e backup associado.
- Verifique SSR, identificação da revisão, `noindex`, temas e rollback.
  Rollback de código não reverte banco, arquivos ou variáveis. Não
  habilitar escrita pública, coleta, anúncios ou indexação editorial.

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

### Preparação do schema: plano antes da aplicação

1. No histórico de build, confirme o SHA completo e use os scripts
   **dessa revisão**. O [registro do executor](../cms/migrate.mjs) é a
   autoridade sobre a ordem. Por exemplo, a revisão publicada
   `052d0e75e5fe058fad54a852dfb8f88eea543d3f` registra **001–004**:
   artigos, autenticação, vínculo console–matéria e catálogo
   normalizado. Uma proposta aberta em PR não altera essa lista.
2. Em terminal autorizado, com as variáveis já carregadas no ambiente
   privado da aplicação, execute **`node scripts/migrate-mysql.mjs`**.
   Esse comando planeja e consulta o histórico, sem criar ou alterar
   tabelas. Confira as pendências com o registro da revisão. Para schema
   vazio, o plano lista todas as migrações dessa revisão em ordem; para
   schema reconhecido, lista apenas as faltantes.
3. Somente depois de conferir o nome do **banco exclusivo do Gameshow**,
   permissões e backup, defina `GAMESHOW_MIGRATION_CONFIRM` com esse nome
   exato e execute `node scripts/migrate-mysql.mjs --apply` a partir da
   mesma revisão. Não copie senhas para comandos, logs, commits ou chat.
   O executor usa lock e hashes; recusa schema desconhecido ou tabelas
   alheias ao projeto. Repita o **plano**, sem `--apply`, para confirmar
   que não há pendências. Não roda em build ou bootstrap.
4. O resultado real da conexão e do plano deve ser comprovado por logs
   higienizados. Não confunda um deploy em `preview` com essa prova.
   Só teste `GAMESHOW_MODE=editorial` após validação da conexão e do
   esquema, usando conteúdo claramente demonstrativo. A entrada pública
   não habilita o painel administrativo.
5. Mantenha **`GAMESHOW_CONSOLE_LIBRARY` sem definir** até confirmar
   uma carga aprovada de dados e a integridade das relações. Esse seletor
   (`mysql`) é independente do modo editorial: o catálogo SQL vazio
   não herda os sete exemplos versionados no Git. Valide contagem,
   filtros e ficha de referência; não use essa flag para simular integração.
