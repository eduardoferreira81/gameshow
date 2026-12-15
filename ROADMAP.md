# Roadmap operacional vivo
**Marcos:** v0.3 `3fe505b` publicada tecnicamente e não homologada; prévia estática, noindex. [Auditoria](docs/auditoria-operacional.md). Publicação editorial é outra decisão.

| ID | Prioridade / objetivo | Dependências | Estado | Aceitação e testes | Evidência / produção |
| --- | --- | --- | --- | --- | --- |
| GS-A01 | P0 · Inventário e governança | Repo, URL pública | Implementado | Identificar árvore, rotas e separação estática/CMS; matriz e retomada versionadas | [Auditoria](docs/auditoria-operacional.md); acompanha PR técnico da Redação |
| GS-A02 | P0 · Contrato de leitura | WordPress e fixtures | Em validação | Trocar adaptadores antes do transporte HTTP; verificar publicação, privados, ordem e páginas | [PR #7](https://github.com/eduardoferreira81/gameshow/pull/7): leitura revista em MariaDB local; não publicado |
| GS-A03 | P0 · MySQL na Hostinger | Acesso autorizado, banco/usuário/root exclusivos | Bloqueado | Testar conexão, migração nativa, rollback e backups em staging protegido | [Roteiro](docs/hostinger-mysql.md); sem teste MySQL público |
| GS-B01 | P0 · Fluxo editorial sem deploy | GS-A02, WordPress local; produção exige A03 | Em validação | Rascunho, revisão, agendamento, publicação e retirada por função; HTML/RSS sem build | `foundation/editorial-slice` e descendentes; smoke só local |
| GS-B02 | P1 · Painel modular | A02, B01, schema/rules | Planejado | Inventariar administração nativa e construir telas faltantes com testes de capabilities e DS | Painel genérico não equivale a todos os módulos |
| GS-B03 | P1 · Mídia editável | WordPress, renderer DS | Em validação | Permissão, licença, verificação de formato, responsividade, ponto focal e origem | `de1bd6a` ponto focal validado localmente; consumo no renderer pendente |
| GS-B04 | P1 · Escrita no contrato | A02, B01 | Em validação | Definir estado e concorrência de rascunho; testar só memória local e WP real sem fallback | [PR #9](https://github.com/eduardoferreira81/gameshow/pull/9): rascunhos passaram no mesmo contrato em MariaDB local; sem publicar |
| GS-C01 | P0 · Redação, perfis e assinaturas | v0.3, fixtures | Publicado | Home/menu, perfis distintos, autoria reversível, busca, compatibilidade de endereços antigos; CI e smoke público | [PR #8](https://github.com/eduardoferreira81/gameshow/pull/8), [5d9549f](https://github.com/eduardoferreira81/gameshow/commit/5d9549fc1d4b816e881a981a4708408f5c7083bb); 44 cenários CI e 4 smoke na Hostinger; demonstração |
| GS-C02 | P1 · Revisões e notas de reviews | B01, integrações DS | Em validação | Nota, plataforma e versões; posteriormente critérios por gênero, notas independentes e metodologia | `9f934d3` nota/plataformas em WP local; não publicado |
| GS-C03 | P1 · Retro Lab de ponta a ponta | B01, C04 | Em validação | Vínculos e histórico editorial, fonte/licença, taxonomia e busca | `2324afc`, `7f6d422` locais/branches; catálogo estático é demo |
| GS-C04 | P1 · Jogos e referências | B01, A02 | Planejado | Relacionar jogo, franquia, estúdio, plataforma e origem verificável; integração admin e página | CPT inicial não equivale a catálogo completo |
| GS-C05 | P1 · Busca e lançamentos | C04, A02 | Planejado | Consulta com filtros e paginação; datas/estimativas; preservar acessibilidade | Busca local e lista estática demonstradas; persistência ainda sem integração |
| GS-C06 | P1 · Homepage dinâmica e áreas | B01, C02–C05, D01 | Planejado | Seções de conteúdo com módulos DS e sem novo deploy; testes de publicação e cache | Visual v0.3 publicado; conteúdo dinâmico não publicado |
| GS-D01 | P1 · Convergência DS e acessibilidade | v0.3, renderer WordPress | Pronto para implementação | Mesmos tokens/temas, CI, avaliação manual, leitores de tela; sem nova identidade | v0.3 CI + Hostinger; nota técnica 89, sem homologação |
| GS-E01 | P0 · Segurança e recuperação | A02/A03, B01/B03 | Em validação | Auth, permissões, validações, sessão, backups testados, observabilidade segura e logs sem segredos | Smoke local parcial; recuperação pública depende de A03 |
| GS-E02 | P1 · SEO e desempenho | C06, A03 | Planejado | SEO técnico, sitemap, canonical, IndexNow sob gate de lançamento; validar LCP/CLS/INP em cenários adequados | noindex ativo; não extrapolar teste de laboratório |
| GS-E03 | P2 · Newsletters e publicidade sem coleta | B01, consentimento e autorização | Planejado | Estados, preferências, posicionamentos e adaptadores testados sem fornecedores pagos | Newsletter/slots visuais; sem conexão ou campanha, não publicados como serviços reais |
| GS-E04 | P2 · Lançamento e homologação | Todos os gates e autorização do proprietário | Bloqueado | Aprovação visual, lançamento explícito e autorização separada para indexação/coleta/monetização | Não declarar conclusão integral |

**Retomada:** integrar o contrato editorial ao ramo WordPress e conectar o ponto focal e o DS ao renderer. Prosseguir na escrita e nas áreas independentes se A03 ficar bloqueado.
