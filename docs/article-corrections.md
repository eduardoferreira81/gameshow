# Correções de matérias já publicadas

A migração 014 referencia a edição pública por site, slug e revisão
imutável durante uma correção. O rascunho e a prévia são privados; artigo,
categoria e capa antigos continuam acessíveis. A lista pública mantém a data
anterior até nova publicação. O rascunho segue o mesmo fluxo de revisão
independente. Publicação imediata ou agendada grava a nova revisão e libera
o marcador antigo na mesma transação. A consulta da capa também confere a
revisão lida para não misturar versões em requisições concorrentes.

`correct` abre um rascunho (editor/superadministrador do site). A ação
`discard-correction` encerra a correção (publisher/admin) e registra uma nova
revisão com o conteúdo antigo, preservando a data pública. As alterações não
publicadas continuam no histórico. Se a capa anterior tiver sido retirada,
não reaparece ao descartar. Edições legadas sem snapshot imutável não entram
nesse fluxo. Retirar uma matéria com correção aberta exige descartar a
correção primeiro, depois arquivar. Ações antigas seguem registradas como
edição/devolução no diário de revisões.

Consumidores que habilitarem esse piloto devem usar
`includeCategories:true` em `createEditorialService` e
`includePublicEditions:true` em `createConsoleArticles`, com as migrações
aplicadas. A mudança não habilita administração ou correções no entrypoint
público. MySQL da hospedagem não foi acionado.
