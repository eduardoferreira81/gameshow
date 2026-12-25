# Gameshow · roadmap operacional

## Situação operacional — 25/12/2026

Base de aferição: [main `404eb67`](https://github.com/eduardoferreira81/gameshow/commit/404eb6729825743016375cc2594dfe03f67cbb4c).
As duas execuções de CI dessa revisão estão aprovadas ([SSR/MySQL](https://github.com/eduardoferreira81/gameshow/actions/runs/51842289590) e [prévia editorial](https://github.com/eduardoferreira81/gameshow/actions/runs/51842289575)). O endereço público atual é [a aplicação Hostinger](https://monumental-mediumorchid-rook-67.hostingersite.com/), com `/healthz` 200 e noindex. A aplicação pública não fornece o SHA no health check observado. Esta seção atualiza o estado corrente; a documentação de 15/12 abaixo é histórico, não a lista de pendências atual.

| ID | Estado atual | Evidência e aceite restante |
| --- | --- | --- |
| GS-A01 / GS-A02 | Implementado e em produção parcial | Portal Node/React, conteúdo editorial no CMS/MySQL, páginas SSR; a home usa a apresentação full-preview integrada. CI testa MySQL 8.4 descartável e publicação sem deploy. Não confundir com homologação integral de todas as rotas. |
| GS-A03 | Implantado; operação em validação | Hostinger responde, acesso ao CMS e registros reais foram usados em rodadas anteriores. Ainda comprovar o procedimento de backup/restauração e rollback na hospedagem, sem tocar dados reais. |
| GS-B01 / GS-B02 | Implementado parcialmente; uso editorial e regressão automatizada | Autenticação e sessões, rascunhos, revisão, aprovação humana, publicação, editor estruturado e correções presentes. CI exercita os fluxos; segurança, recuperação e todas as funções administrativas não têm homologação final. |
| GS-B03 | Implementado parcialmente | Biblioteca categorizada e upload, diretrizes empresariais, prova de licença e revisão humana. O PR [#105](https://github.com/eduardoferreira81/gameshow/pull/105) aplica o mesmo filtro à capa e às galerias, transmite as condições da empresa e foi testado com provedor fictício no MySQL isolado. Ainda falta confirmar a revisão efetiva do worker e testar recuperação do armazenamento persistente. |
| GS-C01 / GS-C02 | Publicado parcialmente | [PR #104](https://github.com/eduardoferreira81/gameshow/pull/104) e [#106](https://github.com/eduardoferreira81/gameshow/pull/106): home editorial, seções, busca filtrada, calendário, Hardware e fichas de consoles. São necessários conteúdo real suficiente em todas as editorias, dados comprovados, vínculos e revisões das fichas e das sugestões relacionadas. Nenhuma review fictícia para preencher a página. |
| GS-D01 | Em validação | Next Level, ajustes premium e tags compartilhadas ([#99](https://github.com/eduardoferreira81/gameshow/pull/99)). CI cobre temas, acessibilidade e larguras móveis; a homologação visual do proprietário e inspeção móvel publicada ainda não são consideradas concluídas. |
| GS-E01 | Parcial, lançamento bloqueado | Noindex mantido. SEO de lançamento, desempenho de campo, procedimentos operacionais, backups/recuperação e revisão completa de segurança permanecem critérios independentes. Sem ativar anúncios ou coleta real. |

Regressão observada no ambiente público: a ficha Switch 2 em EN/ES exibia `Estreia: 2025 · mercados em apuração.` e título do navegador em português. O teste de `server/console-facts.test.mjs` reproduz a regressão na base e passa após a correção (3/3, Node 24 com React real); conteúdo editorial sem tradução permanece intacto. A confirmação de produção depende da implantação desta revisão.

Prioridades executáveis: corrigir regressões verificadas de interface e localização; preservar as capas autorizadas e trocar as de baixa resolução somente por alternativas comprovadamente permitidas; completar o fluxo de mídia e seus testes de restauração; atualizar as fichas e a cobertura editorial com fontes. A ausência de uma tradução deve continuar explícita, sem tradução automática de matéria ou mistura de idiomas. A automação editorial não recebe autorização para publicar. Publicação técnica não equivale ao lançamento editorial nem à aprovação da identidade.

## Histórico técnico — decisões e checkpoints anteriores


**Decisão de 15/12/2026:** React SSR + Node.js + MySQL + CMS próprio. Os
protótipos WordPress estão arquivados nos ramos de experimentação. A prévia
estática Next Level publicada continua como reversão. **Publicado** não implica
**Homologado** pelo proprietário.

| ID | Prioridade | Estado | Aceite e dependências | Evidência / produção |
| --- | --- | --- | --- | --- |
| GS-A01 | P0 | Implementado em ramo | Renderizar as 30 rotas de QA com React servidor sem alterar layout, imagens, links ou temas. | Testes HTTP + matriz Chromium. Produção ainda estática. |
| GS-A02 | P0 | Em validação | MySQL com migração versionada, isolamento por site, sem fallback; integrar consulta SSR e publicação de ponta a ponta. | Teste MariaDB local; MySQL 8.4 na CI, Hostinger não testada. |
| GS-A03 | P0 | Bloqueado para troca pública | Aplicação Node isolada no plano, credenciais privadas, backup e rollback. | Banco criado, conforme proprietário. Acesso, parcela do plano e conectividade não confirmados. |
| GS-B01 | P0 | Em desenvolvimento | Autenticação com sessão, usuários, papéis, rate limit, CSRF, auditoria, interface DS. | API de QA por token já isolada; **não exposta**. Painel e sessões não concluídos. |
| GS-B02 | P0 | Pronto | Editor com blocos, revisões, correção pós-publicação, agendamento e histórico. Depende de GS-B01 para uso fora do teste. | O núcleo atual valida texto simples, revisão de estado e retirada; conteúdo publicado fica somente leitura. |
| GS-B03 | P1 | Planejado | Mídia validada, licença, alt, ponto focal, espaço persistente com backup real. | Não liberar upload até validar armazenamento fora do deploy. |
| GS-C01 | P1 | Planejado | Homepage dinâmica, categorias e destaques CMS sem deploy. | Rotas e DS preservados; artigo e lista de notícias dinâmicos exercitados no SQL. |
| GS-C02 | P1 | Planejado | Jogos, guias, calendário, Redação e Retro Lab administráveis; busca paginada. | Redação e busca demo continuam publicadas no ramo estático sem coleta. |
| GS-D01 | P1 | Em validação | Paridade Next Level nos dois temas e acessibilidade, sem CSS paralelo. | 44 combinações Chromium locais; homologação visual do proprietário pendente. |
| GS-E01 | P1 | Planejado | SEO de produção, feed/sitemap/IndexNow, backups, métricas e rollback. | noindex, robots fechado e anúncios/newsletter desativados durante QA. |

Próximo incremento: sessões e papéis persistentes, log de auditoria e destaques
dinâmicos de homepage, em paralelo com a validação da configuração Hostinger.

### Ciclo operacional: acesso e homologação Node (15/12/2026)

| ID | Estado | Entrega e evidência de aceitação | Pendente |
|---|---|---|---|
| CMS-AUTH-01 | Em validação | Núcleo de login e sessões SQL, auditoria e revogação no logout e na recuperação; testes de SQL isolado e de contrato HTTP | Habilitação de ambiente autenticado, provisionamento de contas, GUI, papéis aplicados ao painel e auditoria operacional |
| CMS-OPS-01 | Em validação | Build verificável, identidade de revisão, smoke HTTPS e procedimento de migração/rollback no PR #12 | Reserva autenticada, conexão MySQL real, restart, logs e rollback na hospedagem; não publicado |
| CMS-OPS-02 | Planejado | Teste de upload com arquivo fictício, reinício/redeploy/rollback e restauração | Diretório privado e esquema de mídia verificados; uploads desativados |
| CMS-OPS-03 | Bloqueado | Corte de domínio com inventário e rollback comprovados | Homologação anterior e consulta ao mecanismo do hPanel; site atual preservado |

### Catálogo público de consoles

- `/consoles/`: catálogo SSR de sete plataformas, com fotografia licenciada e seleção direta de console.
- Cada console tem um índice próprio. As relações editoriais são explícitas e muitos-para-muitos; um estado vazio substitui recomendações artificialmente atribuídas.
- `/consoles/<console>/ficha/`: história, hardware, jogos e dados de vendas/remessas com fonte e escopo, separados das matérias. Primeira entrega: Nintendo 64 e Sega Saturn, com um artigo factual demonstrativo para cada um.
- Continuar com Master System, Game Boy, Game Gear, PC Engine, Neo Geo, Atari e outros após verificar fotografia e informações primárias; completar fichas de Mega Drive, Super Nintendo, PlayStation, NES e Dreamcast. As fotos não trazem marcas como endosso.
- Evolução CMS: relação editorial plataforma–conteúdo persistida em MySQL e edição controlada das fichas; não introduzida nesta entrega. Prévia sem indexação e sem acesso administrativo público.

Segundo incremento do catálogo: as sete fichas desta primeira coleção agora têm
trajetória, especificações e jogos, com vendas ou remessas rotuladas por data e
território. As fontes primárias ficam em cada ficha. Não transformar recortes
japoneses ou de um exercício fiscal em vendas mundiais vitalícias.

A migração aditiva 003 vincula console e matéria por site. Com o modo editorial
legitimamente configurado, o índice de cada console lista apenas matérias
publicadas explicitamente vinculadas; rascunhos, outras instalações e
associações de teste não entram. O modo prévia continua com os exemplos locais
identificados. O teste verifica as duas camadas, SQL e HTML, em banco
descartável; MySQL remoto e habilitação do painel seguem pendentes.

### Console Library 2.0 — primeira entrega vertical

- Inspeção de produção em 15/12: 5 rotas em 1440×900 e 390×844
  (10 capturas), todas SSR 200. Índice tinha sete cards e nenhum filtro.
  Hubs de Saturn/N64 tinham um tipo de matéria cada; fichas tinham cinco
  seções, sem galerias de jogos com capas autorizadas. O Dreamcast usava
  um original JPEG sem alfa.
- Primeira entrega: busca e filtros combináveis via GET preservados na
  URL; ordem, contagem, página anterior/próxima, estado vazio; hubs com
  hero, fabricante, ano, geração e acesso à ficha. Reaproveita os sete
  consoles, remove o falso fundo branco e gera variantes de 450 px,
  com inspeção de alfa também na imagem renderizada. Saturn ganha
  contexto, acessórios, modelos e seleção de jogos com ano/região/fonte.
- A migração aditiva 004 normaliza identificação, regiões, modelos,
  fontes, especificação tipada e imagens por instalação. O catálogo,
  filtros e ficha SQL têm testes com uma referência Saturn descartável.
  O adaptador em produção exige modo editorial e opt-in
  `GAMESHOW_CONSOLE_LIBRARY=mysql`; não ativar no banco vazio.
- Pendentes: povoamento verificado e processo editorial de publicação
  sem deploy, CRUD administrativo realmente protegido, demais tabelas
  de jogos/vendas/acessórios/revisões, galeria com capas autorizadas,
  navegação por relacionamento para todo tipo de conteúdo, expansão
  dos 18 consoles, validação do MySQL na Hostinger e SEO de lançamento.

### Visual Excellence · ciclos de refinamento

A [revisão 2.1](docs/visual-excellence-2.1.md) registra o diagnóstico público, a nova API de ações e os critérios para consolidar os controles restantes.

- Segundo ciclo: aberturas específicas para Notícias, Reviews e Retro Lab;
  variantes reutilizadas em Análises, Guias, Hardware e Lançamentos. Terceiro ciclo:
  aberturas e leitura de matérias, guias e resenhas em componentes reutilizados,
  sem alterar dados, notas ou evidências; próximos: exploração de artigos longos e
  testes reais das editorias publicadas pelo CMS.

1. Levantamento antes do código: 45 rotas auditadas; 96 das 270 combinações
   na Hostinger retornaram 200 e foram capturadas. HTTP 429/timeouts
   limitaram o restante; o mesmo commit reproduziu 270/270 localmente.
2. Primeiro ciclo: assinatura temporária neutra e centralizada, navegação
   para Consoles no desktop e mobile, sem longa prateleira de consoles na
   home. Novo fundamento compartilhado para cards, controles e estados,
   breadcrumb, seletor progressivo e fallback GET sem JS. Ver
   [auditoria e evidências](docs/visual-excellence.md).
3. Próximo ciclo: variantes completas de ações e inputs e catálogo de
   estados; hierarquia dedicada para notícia, review, guia e Retro Lab.
   Revalidar SSR, filtros, assets, links, teclas e temas, e retomar
   auditoria em produção por lotes pequenos.
4. Depois: composição editorial nas páginas internas, busca e páginas
   institucionais; medir regressões e métricas laboratoriais sem tratar
   esses números como métricas reais de usuários. Não remover noindex.
