# Arquitetura inicial
**PHP + WordPress + serviço MySQL da Hostinger**, renderização no servidor pelo tema original. WordPress administra posts, taxonomia, mídia, agenda e permissões. `gs-editorial-core` versiona o contrato para integração editorial; `gs-game-catalog` acrescenta tipos e metadados específicos. Tema usa APIs nativas e pode ser substituído sem mover o banco.

```
Leitor -> WordPress/PHP -> tema SSR -> MySQL local
Redação -> wp-admin/Gutenberg -> revisão/publicação -> MySQL + mídia
Automação futura -> HTTPS -> API editorial v1 -> rascunho
eCalculo futuro -> outra instalação editorial + banco/credenciais próprios
```

Não é um frontend Next.js/headless em produção: um segundo processo obrigaria validar quotas, roteamento, revalidação e compartilhamento de mídia sem necessidade nesta fase. O mesmo CMS pode atender um consumidor headless futuramente de forma independente. Sem worker residente, cache remoto ou banco externo. [Comparativo e gates do plano](docs/arquitetura-cms.md).

## Camadas de apresentação
A folha de estilo do tema contém só metadados. O DS, em `wp-content/themes/gameshow/design-system/`, centraliza primitivos, temas, componentes, composições e o controlador de preferência. A casca WordPress já consome as camadas; a estética inicial foi isolada como variante transitória `legacy`. A galeria `tools/design-lab/` consome exatamente as mesmas folhas de estilo e roda sem CMS, banco ou rede externa. Nunca incluí-la no artefato de deploy.

O HTML permanece renderizado no servidor e neutro quanto à preferência do visitante, inclusive para cache compartilhado. O CSS usa a preferência do sistema e o JS local lê o tema escolhido antes das folhas de estilo; a persistência local não cria variante de cache ou cookie no servidor. Sem JS, o tema automático continua funcional. CMS, dados e API ficam fora do DS; o admin nativo não é redesenhado globalmente. Para futuras extensões administrativas, reaproveitar tokens neutros, formulário e feedback sob um escopo exclusivo do plugin, deixando marca como configuração da instalação.

### Próxima iteração visual: Next Level
A implantação estática inicial (PR #3) carrega somente HTML e ativos locais do DS no mesmo caminho canônico do tema. Não depende de MySQL, não hospeda demonstrações editoriais, não habilita publicidade e mantém noindex. O layout integral do tema, dados, API e fluxo administrativo permanecem no ramo de homologação até que o WordPress tenha seu banco MySQL compatível no plano existente. Na transição, definir a precedência entre o index estático e a raiz WordPress para evitar mascarar o CMS; conferir URL base, permalinks e capacidade de publicar sem deploy antes de trocar a página.
