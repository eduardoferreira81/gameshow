# Gameshow · backlog e evidências

Revisão de 19/12/2026. A especificação permanece em [cms-gameshow-especificacao.md](cms-gameshow-especificacao.md). O estado distingue código na main, testes automatizados e verificação pública na Hostinger. Acesso autenticado e dados internos exigem verificação no ambiente.

| ID | Área | Estado e evidência | Próxima verificação |
| --- | --- | --- | --- |
| CMS-01 | Painel, sessão e perfis | Implementado; testes HTTP/SQL e navegador na CI. Tela de login acessível na Hostinger. | Confirmar sessão e permissões com contas reais. |
| CMS-02 | Publicação manual | Fluxo e auditoria implementados, testes SQL isolados aprovados. | Confirmar publicação controlada sem deploy na hospedagem. |
| CMS-03 | Editor e mídia | Editor, biblioteca e validação de direitos implementados. | Verificar persistência de uploads após reinício e redeploy. |
| CMS-04 | Fontes e evidências | Cadastro e validações implementados. | Validar fontes reais e política editorial. |
| CMS-05 | Radar e fila | Código e testes disponíveis. | Confirmar agendamento do worker e fontes habilitadas. |
| CMS-06 | Redação e revisão | Fluxo e separação de papéis implementados. | Validar operação real; IA e custos dependem de autorização. |
| CMS-07 | Eventos | Cadastro e propostas implementados. | Homologar cobertura de evento real. |
| CMS-08 | Calendário e rumores | Revisões e aprovação implementadas. | Homologar mudança de data e desmentido. |
| CMS-09 | Curadoria e tipos | Consoles, jogos, curadoria e equipe administráveis; portal público responde. | Conferir cobertura e dados reais de cada módulo. |
| CMS-10 | Colaboradores | Perfis e permissões implementados. | Validar contas reais e histórico. |
| CMS-11 | Operação | Controles de fila, custos e pausa implementados. | Testar backup e restauração isolada na Hostinger. |
| CMS-12 | SEO | SSR e controles de indexação implementados. | Autorizar domínio e indexação no lançamento. |
| CMS-13 | Hostinger | Portal SSR e login respondem publicamente em 19/12. | Confirmar revisão implantada, banco, rollback e operação autenticada. |
| CMS-14 | Estatísticas | Coletor e relatório implementados; home publicada entrega data-track=yes em 19/12. Testes SQL na CI. | Confirmar gravação no MySQL pelo relatório autenticado e última visualização. |
| CMS-15 | Idiomas | Tradução manual de matérias e navegação PT/EN/ES implementadas. | Traduções independentes de fichas técnicas e outros registros permanecem pendentes. |
| CMS-16 | Compartilhamento | Botões e eventos de início implementados. | Conferir em dispositivos reais e no relatório. |
| CMS-17 | Aparência | Cinco propostas disponíveis para comparação. | Aprovação visual do proprietário permanece pendente. |

## Métricas reais

O relatório Estatísticas mostra visualizações, sessões estimadas, compartilhamentos iniciados, tempo ativo, páginas, origens, dispositivos, navegadores e idiomas. A marcação pública ativa comprova a configuração do coletor, mas não comprova a persistência de eventos.

Para validar, abrir uma página pública fora de /homologacao/, entrar em Estatísticas e conferir a última visualização gravada e a contagem no período. Sessões usam identificador temporário do navegador e não representam pessoas únicas. Preferências Do Not Track e Global Privacy Control são respeitadas. Dados agregados são retidos por até 90 dias no coletor. Não inserir visitas artificiais para preencher o painel.

## Evidência operacional pendente

Verificar diretório privado persistente de mídia, backups de arquivos e MySQL e restauração em ambiente separado. Confirmar a revisão em execução e a operação do worker. Não habilitar despesas, publicação automática ou indexação sem autorização.
