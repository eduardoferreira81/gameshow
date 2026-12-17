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

### Formatação estruturada na homologação

A mesa oferece intertítulo, negrito, lista e citação no editor. Links em
formato `[texto](https://...)` são renderizados somente com HTTPS e sem
credenciais embutidas. Não se interpreta HTML do conteúdo. Prévia privada e
matéria publicada reutilizam o mesmo interpretador; a revisão preserva o
texto original e a formatação. O marcador explícito mantém as matérias
legadas como texto simples. Tabelas, galerias, embeds e edição WYSIWYG
continuam pendentes; este checkpoint não conclui o CMS.

### Operação de homologação

A mesa permite criar categorias com uma conta administradora, atribuir uma
categoria a uma revisão, recuperar a classificação original, pesquisar e
paginar. Uma imagem precisa de revisão independente antes de aparecer no
portal. Sem publicação, a mídia circula apenas em sessão autenticada.
Agendamentos exigem a revisão aprovada exata, um revisor elegível e fuso
explícito. O executor é separado do servidor, com plano somente leitura por
padrão e confirmação explícita de schema ao aplicar.

Em um ambiente autorizado e isolado, use a CLI
`node scripts/manage-editorial-account.mjs create <site> <login> <papel>`
com senha passada somente pela entrada protegida, nunca como argumento ou
material público. As ações `recover <site> <login>` e
`disable <site> <login>` revogam sessões; apenas o operador com acesso
privilegiado deve usá-las. `GAMESHOW_ACCOUNT_CONFIRM` deve corresponder
exatamente ao schema selecionado e a migração 013 precisa estar aplicada.

### Editor por blocos

O modo por blocos oferece parágrafo, intertítulo, citação, lista e tabela com
prévia por bloco, edição, reposicionamento por teclado ou mouse e remoção
confirmada. É optativo para matéria existente: o conteúdo só muda ao salvar
uma revisão. A aplicação não usa HTML arbitrário para renderizar o texto.
O fluxo de prévia privada e publicação continua utilizando o mesmo
interpretador. A tabela requer legenda e cabeçalhos de coluna, permite de
duas a seis colunas e até doze linhas de dados. Cada célula aceita texto
simples; a visualização usa o padrão DataTable do Design System. Campos
preenchidos não são descartados ao trocar o tipo sem confirmação. Galeria,
vídeos, edição inline totalmente visual e controles de formatação
adicionais ainda não estão cobertos.


### Etiquetas de matérias (migração 015, integração do PR #18)

Um administrador cadastra etiquetas por instalação. A redação pesquisa por
etiqueta e associa até oito a um rascunho. Omitir a lista em uma edição
preserva as associações; enviar uma lista vazia remove as associações do
rascunho. A associação é gravada junto da revisão, sem alterar revisões
anteriores. A correção privada não muda as etiquetas públicas até a
publicação da nova edição. Restaurar uma revisão e descartar uma correção
recuperam a lista daquela edição, e o agendamento copia a revisão aprovada.

Os rótulos são exibidos apenas quando a projeção editorial com taxonomia
está habilitada; a prévia pública sem CMS permanece intacta. Esta etapa
não inclui renomear, excluir ou fundir etiquetas, nem ativar a redação na
Hostinger. A suíte de banco usa exclusivamente instalações descartáveis.
