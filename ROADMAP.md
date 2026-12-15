# Roadmap
| Etapa | Aceitação |
| --- | --- |
| Fundação | Auditoria rastreável; Constituição; ADR; capa e artigos SSR responsivos; banco MySQL compatível local. Testar publicação sem deploy e exclusão de rascunhos. |
| Catálogo e redação | Retro Lab com metadados, busca por texto e filtros por plataforma/tipo; versão/histórico e páginas de persona ligadas às matérias. Verificar fonte e estados de evidência. |
| Fluxo editorial | Medir revisão, agendamento, rota de rastreamento, autoria, restauração de revisão, API revogável, idempotência e auditoria. Adicionar jogos, calendário, destaque e mídias com aprovação de direitos. |
| SEO e anúncios | Validar JSON-LD, canônicas, sitemaps, feeds, cache e preview; espaços sem CLS e sem scripts comerciais. |
| Homologação | Testar dispositivos, teclado/zoom, métricas, ameaças na aplicação, permissões e restore DB+mídia em staging autorizado; confirmar headroom Hostinger antes do deploy. |
| Publicação | Exige identidade aprovada, domínio autorizado, revisão de direitos e aprovação expressa. Não iniciar automaticamente. |

A aprovação em um cenário não implica conclusão de toda a etapa. Atualizar com links de teste e limitações.

## Continuidade após a revisão visual (15/12)
- Separar decisão visual da entrega técnica: as quatro propostas ficam no Lab interno; até escolha explícita, manter a pele provisória do WordPress.
- Próxima tarefa independente: relação entre artigo e ficha Retro Lab, histórico de versões com fontes/licenças e verificação independente; depois prova de invalidação SSR + RSS/sitemap em instalação autorizada.
- A camada de edição/revisão/agenda do core já foi exercitada em banco local; o cron da Hostinger, o cache, restauração e limites do plano não herdam essa aprovação.
- Cancelar merge automático à `main` de qualquer mudança que ainda dependa do banco. Nunca publicar o Lab ou demonstrações. Com a instalação do banco informada pelo proprietário, validar acesso/escopo e staging antes de promover conteúdo real.
- A evolução ocorre em ciclos agendados em dias úteis (11h10, 14h10 e 17h10 de Brasília, horários flexíveis), sem depender de um novo pedido para retomar e sem execução permanente entre os ciclos.

### Retomada do Retro Lab
Vínculo matéria ↔ ficha publicado somente no ramo de desenvolvimento, com verificação local de permissões, privacidade e navegação nos dois sentidos. Próximo ciclo: histórico de versões e fontes (sem esperar decisão visual), depois SEO de matéria e catálogo quando a integração de banco e cache estiver autorizada.

### Next Level: sequência de homologação
1. Capa, leitura, listagens, busca, Retro Lab e perfis: homologação local com dados fictícios nas seis larguras em ambos os temas. Catálogo permanece ferramenta interna.
2. Consolidar componentes de avaliação e cadastro de notas reais no CMS com validação de faixa e direito de publicação; integrar guia, calendário, hardware, publicidade e newsletter somente com conteúdo e consentimento apropriados.
3. Completar inventário dos primitivos e componentes restantes; harmonizar páginas secundárias e camada administrativa; testes por teclado, leitor de tela, viewport e navegador real. Sem prometer conformidade WCAG por automação isolada.
4. Validar WordPress com MySQL da Hostinger, arquitetura de uploads, cache, cron, backup e rollback. Manter versão estática até o ambiente passar no teste. Só publicar conteúdo editorial verificado; não importar fixtures.
5. Fazer orçamento de mídia e testes em rede móvel. Acompanhar LCP/INP/CLS em produção quando houver amostra, sem confundir com resultado laboratorial.
