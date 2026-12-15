# Fluxo editorial local

1. Uma conta de integração com papel de colaborador cria rascunho via `POST /wp-json/editorial/v1/articles`. A rota exige autenticação e uma chave UUID de idempotência. Não aceita publicação, mesmo que o pedido inclua `status=publish`.
2. O colaborador revisa no editor WordPress e usa **Enviar para revisão**. O estado pendente não entra na consulta pública. A rota editorial não substitui o editor visual, a fila de revisão nem o controle de permissões nativo.
3. O editor confere fatos, autoria, fontes e direitos. As revisões do WordPress permitem comparar/restaurar texto. Restauração não substitui backups e não cobre o histórico integral de configurações, mídias e metadados.
4. O editor publica ou agenda no WordPress. Agendamentos dependem da execução do mecanismo de cron; verificar em staging autorizado o fuso, a tolerância de atraso, a configuração do cron do hPanel e a invalidação de caches após publicação, edição, restauração ou retirada. Não registrar agendamento em produção neste estágio.
5. A consulta pública só lista artigos publicados, sem senha. O portal de demonstração continua fora da indexação; as credenciais de uma futura integração não devem ser compartilhadas entre instalações.

## Verificação local

Na instalação descartável com PHP, WordPress, MySQL/MariaDB e os dois plugins ativos:

```sh
GAMESHOW_DISPOSABLE_DB=yes wp eval-file wp-content/plugins/gs-editorial-core/tests/smoke.php --skip-themes
```

A suíte exercita permissões pelo REST nativo, publicação negada para colaborador, envio para revisão, restauração de revisão e agendamento por editor. Ela chama o handler real do WordPress antes e depois do vencimento simulado de um único registro de teste; não mede atrasos do agendador da Hostinger. O teste cria e remove apenas registros fictícios e exige flag de ambiente descartável. Não rodar contra dados reais.

A idempotência da API é restrita à conta de autoria e à instalação, usa lock do MySQL/MariaDB e falha sem gravar se indisponível. Exclusão permanente do post encerra a proteção daquela chave; não é um registro de auditoria imutável. Homologar o lock, o cache e fluxo de credenciais no plano real antes de habilitar a automação.
