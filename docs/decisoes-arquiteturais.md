# Decisões
- ADR-001: WordPress/MySQL e tema SSR, frente a CMS Node e CMS próprio. Ver `arquitetura-cms.md`. Reavaliar apenas com evidência de requisito nativo não atendido.
- ADR-002: API editorial e plugin genérico separados do catálogo de games. Contratos não compartilham conteúdo, credenciais ou banco com eCalculo.
- ADR-003: ambiente de desenvolvimento fora de produção; branch de fundação, ativos originais e dados sintéticos somente em banco local. Não versionar WordPress, dados, mídia ou segredos.
- ADR-004: galeria HTML estática sem dependências no runtime, não um Storybook publicado; usa o mesmo pacote CSS e mantém o stack PHP/MySQL. Node/Playwright são somente QA.
- ADR-005: tema local antes do CSS e sem cookie de servidor para preservar HTML SSR e não multiplicar o cache. Claro/escuro usa papéis semânticos, não regras por rota.
- ADR-006: publicação automática da main é uma fronteira de implantação. Propostas, dados de teste e mudanças dependentes de banco permanecem em ramo interno de desenvolvimento.
