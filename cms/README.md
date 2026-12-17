
### Recuperação operacional, sem rota pública

`scripts/recover-admin.mjs <site> <login>` usa as variáveis privadas MySQL e lê a nova senha apenas por stdin. Em terminal Bash autorizado, com ambiente já configurado, use `read -rs TEMP_PASSWORD; printf '%s\n' "$TEMP_PASSWORD" | node scripts/recover-admin.mjs <site> <login>; unset TEMP_PASSWORD`. Não coloque a senha no comando, histórico, Git ou chat. A ação exige conta ativa, troca a senha e revoga sessões numa transação auditada. Não envia e-mail nem expõe um endpoint de recuperação. A integração do fluxo editorial com papéis da sessão e o painel continuam pendentes. O handler HTTP só é injetado nos testes; o processo publicado não o monta.

## Planejamento editorial

Consulte a [especificação oficial](../docs/cms-gameshow-especificacao.md) e o [backlog de entrega](../docs/cms-gameshow-backlog.md). A especificação descreve funcionalidades planejadas e critérios de aceite.
