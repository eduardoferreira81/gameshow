# Mesa de matérias: piloto isolado

O PR #18 acrescenta à homologação uma mesa de matérias de texto simples.
Não habilita rotas administrativas no servidor da Hostinger. A migração
`009-article-revisions.sql` é incremental e não foi aplicada em produção.

1. Editor cria ou altera rascunho e pode abrir a prévia privada da última
   revisão salva. O endereço público segue respondendo 404.
2. Editor envia para revisão. Outra conta, com permissão de publicação,
   devolve para ajustes ou aprova e publica. Aprovação sozinha não torna
   público. A publicação só é efetiva após a confirmação da transação.
3. Na mesma instância SSR, a notícia passa a ser servida com `noindex` no
   piloto. Arquivar retira a matéria; reabrir como rascunho não a republica.
4. Editor pode restaurar uma versão anterior para um rascunho ativo. A
   restauração gera outra revisão; o histórico não é sobrescrito.

A interface reaproveita os componentes, temas e estados existentes do painel.
O backend usa cookies do piloto, origem, CSRF, escopo por site e versão
esperada. Conteúdo de matéria e prévia é texto, sem HTML arbitrário.
Alterações de estado e snapshots são gravados na mesma transação.
A lista mostra as 30 atualizações mais recentes e aceita busca pelo
identificador exato; o histórico mostra até 20 revisões.

Teste automatizado: duas sessões reais, SQL descartável, servidor SSR e
Chromium via TLS local, do rascunho até o arquivamento/reabertura. Não é
homologação da Hostinger. Próximos blocos: blocos editoriais estruturados,
classificação, mídia por matéria e agendamento; depois ensaio controlado
no ambiente de homologação remoto.
