# Agendamento de publicação da redação

O agendamento aponta para uma única revisão **aprovada**. Ele não cria um
rascunho alternativo e não publica antes da hora. A pessoa que enviou a
matéria não pode agendá-la, mesmo se também for administradora. O publicador
deve continuar habilitado e ter a função apropriada no momento da execução.
Se a revisão mudar, a autorização deixar de valer ou a imagem aprovada não
estiver mais publicável, o agendamento termina bloqueado e o evento registra
o motivo. A matéria não é alterada nesse caso.

A API de integração aceita data/hora com fuso explícito, como
`2028-11-25T09:30-03:00`. O servidor converte para UTC e rejeita horários
locais ambíguos ou datas inválidas. O status do agendamento devolve UTC em
ISO 8601. O painel deve exigir o fuso explicitamente (por exemplo, exibir
“Brasília (UTC−03:00)” para um campo ancorado nesse fuso).
Agendar, reagendar e cancelar exigem uma versão exata do agendamento; a
primeira gravação usa `expectedVersion: 0`. Uma disputa entre cancelamento,
reagendamento e execução é resolvida no banco pelo bloqueio da matéria.
O registro de auditoria mantém as ações, a conta, a data e a revisão alvo.

## Operação sem processo permanente

Depois de aplicar e validar as migrações da instalação em homologação,
credenciais MySQL devem vir da configuração, nunca de parâmetros ou logs.
Com `GAMESHOW_SITE_ID` definido, a execução sem argumentos é somente leitura:

```sh
node scripts/publish-due-articles.mjs
```

Antes de usar no cron da instalação confirmada, execute manualmente com uma
matéria de teste. Para gravar, configure `GAMESHOW_SCHEDULE_CONFIRM` com
`<schema>:<site>` e execute:

```sh
node scripts/publish-due-articles.mjs --apply
```

O script informa apenas totais. Processa até 25 agendamentos vencidos por
execução; tarefas posteriores aguardam a próxima passagem. O horário é a
data mínima, não garantia de execução no segundo especificado. Execuções
simultâneas não publicam a mesma revisão duas vezes. Falhas de execução dão
código de saída não zero e mantêm a tarefa pendente para nova tentativa;
bloqueios editoriais são separados e exigem um novo agendamento quando
resolvidos. A requisição pública jamais executa a fila. A periodicidade e
o acesso ao comando na Hostinger precisam ser validados na conta antes da
ativação. Este documento não registra ativação de cron ou publicação real.
