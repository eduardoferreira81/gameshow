# Fila de cobertura editorial

O CMS mantém a fila na rodada existente, sem ativar o worker nem alterar sua frequência. Uma rodada nova captura os canais conhecidos de todas as empresas, inclusive desabilitadas. Uma empresa sem canal permanece pendente. O consumidor deve descobrir e acrescentar canais, examinar as páginas e registrar as evidências. O histórico de auditoria do catálogo não comprova uma consulta atual.

As operações HTTP usam a autenticação existente do conector. `GET coverage` retorna a última rodada; `GET coverage?runId=...` consulta uma específica. `POST coverage-start` inicia; `POST coverage-queue` recebe `{runId, revision, items}`; `POST coverage-finish` encerra; `POST coverage-resume` retoma uma rodada incompleta preservando a fila. Todos os registros e a retomada exigem a revisão atual: em conflito, recarregue e reaplique apenas o trabalho ainda pertinente. A fila é persistida em MySQL como parte do snapshot, sem nova migração.

Itens de `coverage-queue`:

- Canal: `{kind:"channel", slug, url, status:"pending"|"verified"|"blocked", detail, dates}`. A verificação exige evidência e as datas efetivamente examinadas; bloqueio exige motivo. Canais novos podem ser acrescentados. Alterar um canal invalida a conclusão anterior da empresa.
- Empresa: `{kind:"company", slug, detail, pressEvidence}` registra a checagem dos canais e da imprensa, somente após todos os canais conhecidos terem sido verificados. Essas informações são declarações do operador; não substituem a conferência das fontes.
- Pauta: `{kind:"candidate", slug, url, title, status, detail, articleSlug?}`. Estados: `pending`, `covered`, `outside_date`, `not_news`, `date_pending`, `source_pending`, `media_pending`, `ready`, `review`, `failed`. Para `covered` e `review`, informe o slug correspondente. URLs são normalizadas e identificadas pelo mesmo hash das origens editoriais; a correspondência de URL não dispensa comparação do fato nem a conferência da resposta real do CMS.

Uma rodada só recebe estado completo quando todas as empresas foram concluídas e não há pauta pendente ou bloqueada. Isso representa o trabalho registrado, não uma garantia de que a internet inteira ou todas as notícias existentes foram descobertas. Leia o catálogo e o índice de matérias novamente em cada nova rodada; reconsulte o índice imediatamente antes de criar matérias. Bloqueios, fontes sem data e direitos pendentes não devem ser tratados como ausência de notícia. A criação, envio à revisão e publicação continuam sujeitos às regras editoriais existentes.

Estas rotas precisam ser expostas pelas ações do aplicativo Conector privado Gameshow e utilizadas pelo agendamento para que o DOT grave a fila. Alterar apenas o servidor não atualiza o aplicativo nem configura automaticamente o agendamento. Até essa integração, o painel não demonstra a cobertura real das rodadas do DOT.
