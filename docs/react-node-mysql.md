# Gameshow · migração React SSR, Node e CMS próprio

Decisão do proprietário em 15/12/2026. O repositório continua no mesmo
projeto. Os ramos WP e suas evidências são históricos; não devem ser
integrados ou publicados. Não há remoção de arquivos no site ativo.

## Auditoria de entrada

- Main estática em `cadd806`: 30 documentos, fontes locais, tokens, temas,
  Redação, calendário, Retro Lab, créditos, homepage e busca demonstrativa.
- Hostinger respondeu com o marcador `next-level-qa-v0.3-redacao` antes da
  migração. Não foi reconfigurada.
- O diretório histórico do DS contém CSS/JS/fontes e imagens, não requer
  WordPress. A rota Node canônica usa `/assets/next-level/`; a antiga URL de
  ativos continua compatível, sem executar PHP. O servidor não disponibiliza os arquivos internos do repositório.
- A rota antiga Personagens agora é 301 dentro do servidor Node, preservando
  Redação. Rótulos e notas de demonstração continuam explícitos.

## Implementação e decisão do framework

React DOM Server entrega HTML completo, sem depender de hidratação para
conteúdo, tema, navegação e acessibilidade. O adaptador de transição converte
em elementos React apenas as páginas **versionadas e geradas pelo projeto**
e unifica o layout e o DS. Não injeta HTML editorial do banco: o artigo
dinâmico é um componente React com campos de texto escapados. Portar
gradualmente os blocos hoje gerados em Python sem redefinir a identidade.

Next.js oferece SSR e roteamento completo e está previsto na documentação
Hostinger, mas não é requisito para a primeira entrega. Node HTTP + React DOM
Server reduz a mudança de toolchain e permite medir paridade com o site
atual, sem cache complexo ou dependência de build na edição. Reavaliar Next
somente após medir necessidade operacional e benefício.

O CMS próprio começa com InnoDB, SQL parametrizado, chave `site_id + slug`,
índice de conteúdo público e atualização condicional da revisão. A API de
QA aceita tokens separados por função em teste isolado; não substitui login,
sessões, rate limiting, autoria individual ou auditoria, e no servidor
implantável permanece desligada. A consulta renderiza só publicados;
rascunhos, revisão e arquivados não entram no portal. A lista de notícias lê os artigos publicados a cada requisição. A homepage do ensaio
continua estática; falta automatizar destaque/lista, mídia, histórico e
agendamento. A migração é aplicada deliberadamente; não no startup.

## Validação e fronteira de implantação

`npm test` verifica 30 rotas SSR, ativos, 301, noindex e inacessibilidade de
código/configuração. Playwright usa a matriz de seis larguras em ambos os
temas; apenas seu contexto injetor de axe ignora a CSP. A CI tem MySQL 8.4
descartável, nunca credenciais reais. A CI fixa a chave RSA pública lida direto
do seu contêiner; não aceita recuperação de chave pelo cliente sem TLS. Para repetir com banco local descartável
na porta testada, configure `GS_TEST_SQL_DISPOSABLE=yes` e
`GS_TEST_SQL_PORT`. O teste cria e remove unicamente seu schema aleatório.
Nunca execute esse teste contra banco existente ou hPanel de produção.

Migração técnica e indexação comercial não são o mesmo: noindex permanece.
Recuperação de código e restauração do banco/mídia são processos separados.
Nada foi publicado com Node na Hostinger neste incremento.
