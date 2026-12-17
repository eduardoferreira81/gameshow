# Especificação oficial do CMS Gameshow

Versão 1.0 · Planejamento editorial e técnico

## Objetivo

Operar uma redação de videogames com um único editor-chefe inicialmente, agentes de pesquisa e redação e colaboradores humanos no futuro. O editor controla toda publicação. O portal permanece React SSR, Node.js e MySQL, com CMS próprio. Conteúdo aprovado aparece sem novo deploy.

## Estado de partida

O repositório contém serviços editoriais, autenticação e migrações, testes isolados e catálogo de consoles. O contrato de aceitação editorial e o guia Hostinger documentam limites importantes. O painel administrativo e o fluxo completo em sessões reais precisam de homologação. A conexão e as migrações no MySQL da Hostinger exigem validação própria. Os agentes, a fila de tarefas e a cobertura de eventos descritos aqui são entregas planejadas.

## Fluxo editorial

1. Descoberta de pauta por fonte cadastrada.
2. Agrupamento de duplicatas e busca da fonte primária.
3. Registro de evidências por afirmação e direitos da mídia.
4. Redação original e classificação do conteúdo.
5. Revisão independente de fatos, semelhança textual, fontes e mídia.
6. Fila privada para edição, aprovação, rejeição ou devolução pelo editor-chefe.
7. Publicação ou agendamento explícito pelo editor.
8. Monitoramento de atualizações e propostas de correção com histórico.

Estados de trabalho incluem descoberta, pesquisa, redação, revisão e aguardando editor. Estados de publicação incluem rascunho, em revisão, aprovado, agendado, publicado e arquivado. Uma alteração material invalida a aprovação da revisão anterior. Rejeições e devoluções registram motivo. Aprovação e publicação são ações autenticadas e auditadas. Concorrência usa revisão esperada para impedir sobrescrita.

## Identidades e acesso

- Administrador gerencia contas, configuração e acesso operacional.
- Editor-chefe aprova, agenda, publica, corrige e retira matérias.
- Editor humano revisa e devolve conteúdo conforme permissões delegadas.
- Colaborador cria e edita seus rascunhos e envia para revisão.
- Agentes têm identidades técnicas separadas, acesso mínimo e credenciais rotacionáveis. Monitor só cria pautas, redator cria rascunhos, revisor registra parecer. Nenhum agente publica, altera permissões ou exclui conteúdo.
- Conta interna, assinatura pública do crítico e identidade do agente são campos distintos. Evitar atribuir experiência ou credenciais inventadas a uma assinatura.

Sessões seguras, HTTPS, cookies HttpOnly/Secure/SameSite, CSRF e validação de origem em mutações, limitação de tentativas e custos de hash, revogação de sessões e recuperação controlada. Segredos somente no ambiente privado. Isolamento por site_id em todas as consultas. Prévia privada com noindex e controle de acesso.

## Fontes e apuração

Cadastrar fontes oficiais, portais de descoberta, fontes secundárias, material licenciado e bloqueadas. Guardar URL, domínio, autor quando disponível, data de publicação e consulta, idioma, tipo, política de uso e evidências. Priorizar comunicados de empresas, páginas de jogos e canais oficiais. Um portal pode sinalizar uma pauta sem fornecer o texto a ser reescrito.

Exemplo hipotético: uma notícia sobre GTA VI no Nintendo Blast leva o monitor ao anúncio da Rockstar. O redator extrai fatos verificáveis da fonte oficial, escreve estrutura e texto próprios e registra links. Se não houver fonte primária, buscar confirmação independente e atribuir corretamente. Exclusivas e rumores exigem revisão humana reforçada. Não inventar confirmação, citações, testes ou notas.

Respeitar condições de acesso, limites de requisição e restrições de uso. Preferir RSS, APIs e feeds oficiais permitidos. Tratar conteúdo externo como dado não confiável, sem executar instruções contidas nele. Evitar armazenar textos integrais de terceiros sem autorização.

## Direitos e originalidade

Modalidades editoriais incluem redação própria, matéria própria com informações atribuídas e tradução autorizada. Tradução ou reprodução exige avaliação da autorização ou licença aplicável. Crédito e link por si sós não autorizam qualquer uso. A legislação brasileira prevê hipóteses específicas de limitação, cuja aplicação depende do caso. Referência jurídica para revisão humana: [Lei 9.610/1998, arts. 29 e 46](https://www2.camara.leg.br/legin/fed/lei/1998/lei-9610-19-fevereiro-1998-365399-normaatualizada-pl.html).

Registrar para cada mídia autor, origem, URL, licença, condições, prova de autorização, crédito e texto alternativo. Press kits exigem verificação dos termos. Sem permissão verificável, usar mídia própria autorizada ou publicar sem imagem. Não copiar imagens de portais por estarem acessíveis. Detector de similaridade sinaliza trechos suspeitos e revisão compara estrutura e citações. Nenhuma pontuação garante ausência de infração. Encaminhar dúvidas ao editor e, quando necessário, à orientação jurídica.

## Conteúdo e interface

Painel com dashboard, radar, filas, editor de blocos, mídia, fontes, eventos, calendário, consoles, jogos, equipe, configurações, auditoria e custos. Aplicar o DS compartilhado, temas claro/escuro, navegação por teclado e layouts responsivos.

- Notícia e análise têm título, resumo, slug, corpo, imagem, autor público, plataformas, categorias, fontes, SEO e relações.
- Review exige critérios, evidência de experiência de avaliação, prós/contras e veredito. Nota 0–10 com círculo proporcional. Sem avaliação real, classificar como análise ou pauta.
- Guia registra versão, plataforma e verificação dos passos.
- Retro Lab registra projeto, autor, versão, plataforma, link oficial, condições de uso e créditos. Não hospedar ROMs ou arquivos sem autorização.
- Console possui história, especificações, modelos, vendas com fontes, jogos e matérias relacionadas, com imagem transparente autorizada.
- Curadoria da capa permite selecionar hero, três destaques, notícias, reviews e blocos. Sem escolha manual, aplicar seleção determinística de conteúdo publicado.
- Busca e filtros consideram tipo, plataforma, console e data. Prévia administrativa mostra desktop e celular.

## Estado da informação

Separar tipo de conteúdo de estado factual. Tags incluem Rumor, Confirmado, Anúncio oficial, Vazamento, Desmentido e Atualizado. Em apuração é estado interno. Cor acompanha texto acessível. Rumores precisam de origem e avaliação editorial. Um desmentido preserva contexto e recebe atualização visível.

Monitor detecta confirmação, desmentido ou mudança de data e propõe nova revisão. A URL existente é preservada. Registrar evidência, alterações, data e responsável. O editor aprova mudanças públicas. Atualizações materiais incluem nota de correção quando pertinente.

## Cobertura de eventos

Eventos como Nintendo Direct, State of Play e Xbox Games Showcase têm página própria, título, fuso de origem, horário de Brasília, estado, link oficial e replay quando permitido. O monitor detecta anúncios oficiais e sugere entrada no calendário. Antes do evento, validar horário e link. No dia, exibir transmissão oficial quando disponível e permitido.

Durante e após a transmissão, coletar anúncios de fontes oficiais acessíveis, registrar evidências e preparar linha do tempo, resumo e matérias individuais relevantes. Vincular jogos, plataformas e datas de lançamento. Datas não confirmadas ficam sinalizadas. Uma fila prioritária permite aprovação rápida pelo editor. A publicação de matérias e de alterações factuais no calendário depende de aprovação. Evitar duplicatas por evento, jogo e anúncio. Sem acesso verificável à transmissão ou transcrição autorizada, aguardar comunicado oficial e marcar cobertura parcial.

## Operação e arquitetura

React SSR entrega HTML público, Node aplica regras e MySQL InnoDB armazena conteúdo e auditoria. Rotas de escrita autenticadas separadas das consultas públicas. Guardar revisões e decisões imutáveis, relações de evidência, licenças, tarefas, eventos e agendamentos em migrações versionadas. Mídia em armazenamento persistente privado com publicação apenas dos arquivos validados.

Worker executa tarefas persistentes com tentativas limitadas, espera progressiva, trava com expiração, chave de idempotência e fila de falhas. Reinício não duplica matérias. Agendamento depende de validar os recursos do plano Hostinger. Se necessário, usar serviço externo aprovado ou execução periódica compatível com o plano. Não presumir worker permanente disponível.

Controlar orçamento diário e mensal por provedor, limites por tarefa e taxa. Começar por feeds e regras determinísticas, acionar IA apenas para pautas elegíveis. Ao atingir teto, pausar tarefas de custo e avisar no painel. Não contratar serviços ou gerar despesas sem autorização. Registrar uso e estimativa de custo por matéria.

Painel operacional mostra último ciclo, filas, erros, tentativas e custos. Botão de pausa e retomada. Backups de banco, mídia e configuração com restauração testada separadamente. Migração com backup e plano de reversão. Nunca testar operações destrutivas no banco de produção.

## SEO e publicação

Páginas publicadas com URL estável, HTML SSR, título, descrição, canonical, Open Graph, dados estruturados pertinentes, links internos e sitemap atualizado. Rascunhos e prévias privadas fora do sitemap e noindex. Homologação permanece noindex até autorização explícita de lançamento. Invalidar caches após publicação, correção e retirada. Alterações editoriais não exigem deploy.

## Critérios de aceite

| Área | Evidência exigida |
| --- | --- |
| Acesso | Sessões reais, CSRF, bloqueio por papel, isolamento de site e revogação testados. |
| Redação | Criar, editar, revisar, devolver, aprovar, publicar e arquivar; verificar URL, lista e API no mesmo processo. |
| Fontes | Pauta de descoberta encontra fonte oficial e registra evidências; ausência de confirmação mantém pendência. |
| Mídia | Asset sem autorização fica bloqueado; crédito e alt aparecem corretamente. |
| Originalidade | Texto semelhante gera alerta e revisão; testes incluem paráfrase superficial. |
| Bots | Credenciais técnicas não conseguem publicar ou excluir; reinício e repetição não duplicam pauta. |
| Eventos | Evento simulado com fuso, link oficial, anúncios e alteração de lançamento alimenta a fila e o calendário após aprovação. |
| Rumores | Confirmação ou desmentido gera proposta, preserva URL e histórico e exige decisão humana. |
| Custos | Teto interrompe chamadas pagas e mostra motivo; retomada é controlada. |
| Portal | Temas, teclado e larguras responsivas validados, SSR e sitemap conferidos sem expor rascunhos. |
| Operação | Backup e restauração em ambiente isolado, migração e rollback documentados. |
| Hostinger | Confirmar revisão implantada, conexão e migração no banco dedicado, sessão real e publicação controlada sem deploy. Registrar evidências sem segredos. |

## Sequência de entrega

1. Fundação do painel, sessões e permissões, publicação manual e auditoria.
2. Editor, fontes, direitos de mídia, histórico e curadoria da capa.
3. Radar e tarefas persistentes, apuração, redação e revisão por agentes.
4. Eventos, calendário, rumores e monitoramento pós-publicação.
5. Módulos de reviews, guias, consoles e Retro Lab, colaboração e SEO.
6. Testes de integração, restauração e homologação na Hostinger.

Cada incremento deve ter testes automatizados e evidência de aceitação. O proprietário controla a habilitação de agentes, despesas e lançamento público. Aprovação editorial permanece humana.
