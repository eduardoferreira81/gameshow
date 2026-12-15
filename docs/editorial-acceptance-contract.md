# Critérios reutilizáveis do fluxo editorial

A biblioteca de consoles e a redação são domínios do Gameshow. O contrato
editorial pode orientar um adaptador futuro em outro portal, inclusive o
eCalculo, sem compartilhar banco, conta, cookie, identidade de publicação,
tema ou deploy. Este documento não altera nem presume que o eCalculo
tenha um banco de conteúdo operacional.

| Critério | Evidência exigida |
| --- | --- |
| Rascunho privado | A URL pública e a listagem não mostram a matéria antes de publicação; a prévia autorizada não é indexada. |
| Revisão separada | O autor do envio não conclui sua própria aprovação. Teste identidades e sessão reais para a interface, não apenas tokens de laboratório. |
| Publicação sem deploy | No mesmo processo e revisão de software, publique e cheque página/índice/API; arquive e cheque que todos deixam de exibi-la. Uma alteração no número da revisão do conteúdo não é um deploy. |
| Atualizações concorrentes | Rejeite revisão desatualizada, não sobrescreva conteúdo e registre quem iniciou e concluiu a transição. |
| Identidade editorial | Assinatura pública/voz editorial, conta autora, pessoa revisora e ator de automação são referências distintas. Não derive autoria da última sessão nem invente credenciais pessoais. |
| Mídia | Não mostrar asset sem procedência, licença e validação confirmadas; crédito/alt próprios. Rascunho e mídia pendente não vazam. |
| Isolamento | Ações e consultas pertencem à instalação, conteúdo público é limitado a campos públicos e cadastros de outra instalação não aparecem. |
| Cache e descoberta | Se houver cache, invalidar após mudanças publicadas; noindex de homologação independe da assinatura, status editorial ou URL. |

O teste `cms/editorial.integration.test.mjs` percorre o fluxo com
MySQL descartável e a mesma revisão em `/healthz`. O HTTP administrativo
que ele injeta é apenas de teste. Validação do painel em sessão real,
snapshots de revisões, auditoria e assinatura na interface permanecem
critérios de entrega, não resultados já homologados em produção.
