# Decisões
- ADR-001: WordPress/MySQL e tema SSR, frente a CMS Node e CMS próprio. Ver `arquitetura-cms.md`. Reavaliar apenas com evidência de requisito nativo não atendido.
- ADR-002: API editorial e plugin genérico separados do catálogo de games. Contratos não compartilham conteúdo, credenciais ou banco com eCalculo.
- ADR-003: ambiente de desenvolvimento fora de produção; branch de fundação, ativos originais e dados sintéticos somente em banco local. Não versionar WordPress, dados, mídia ou segredos.
