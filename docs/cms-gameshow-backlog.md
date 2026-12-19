# CMS Gameshow · backlog de entrega

Referência: [Especificação oficial](cms-gameshow-especificacao.md). Este backlog registra entregas planejadas. Marcar concluído somente com evidência vinculada ao PR e ambiente.

| ID | Entrega | Aceite | Estado |
| --- | --- | --- | --- |
| CMS-01 | Painel, sessão e perfis | Login/logout reais, CSRF, papéis e isolamento testados | Pendente |
| CMS-02 | Publicação manual | Fluxo completo, revisão concorrente e auditoria; sem deploy | Pendente |
| CMS-03 | Editor e mídia | Blocos, prévia responsiva, licença e créditos validados | Pendente |
| CMS-04 | Fontes e evidências | Origem, URL, data e afirmações rastreáveis | Pendente |
| CMS-05 | Radar e fila | RSS/API permitidos, deduplicação, retomada e limites | Pendente |
| CMS-06 | Redação e revisão | Agentes separados, originalidade, aprovação humana obrigatória | Pendente |
| CMS-07 | Eventos | Link oficial, fuso, linha do tempo e anúncios relacionados | Pendente |
| CMS-08 | Calendário e rumores | Atualização proposta, aprovação e histórico preservado | Pendente |
| CMS-09 | Curadoria e tipos | Hero, destaques, reviews, guias, consoles e Retro Lab | Pendente |
| CMS-10 | Colaboradores | Convites, perfis, permissões e histórico | Pendente |
| CMS-11 | Operação | Custos, pausa, falhas, backups e restauração isolada | Pendente |
| CMS-12 | SEO | SSR, canonical, sitemap e noindex de prévias | Pendente |
| CMS-13 | Homologação Hostinger | Revisão implantada, MySQL dedicado e publicação controlada | Pendente |

CMS-01 e CMS-02 dependem da fundação existente e da validação de segurança. CMS-03 e CMS-04 precedem a ativação de agentes. CMS-05 e CMS-06 dependem de limites de custo e controles de acesso. CMS-07 e CMS-08 usam a mesma fila auditada. A indexação pública depende de autorização explícita.

## Evidência por incremento

Registrar revisão de código, testes executados, resultados, pendências, riscos e ambiente. Testes destrutivos usam apenas banco descartável. A aprovação de uma entrega de código não habilita publicação automática ou consumo pago de IA.

## Pendência operacional na Hostinger

- Verificar se `GAMESHOW_MEDIA_DIR` aponta para um diretório privado e persistente.
- Confirmar que os uploads do CMS sobrevivem a redeploys e reinícios.
- Verificar backup e testar a restauração dos arquivos e dos metadados MySQL em ambiente separado.

Estado: pendente de verificação na Hostinger.
