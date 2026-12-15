# Arquitetura inicial
**PHP + WordPress + serviço MySQL da Hostinger**, renderização no servidor pelo tema original. WordPress administra posts, taxonomia, mídia, agenda e permissões. `gs-editorial-core` versiona o contrato para integração editorial; `gs-game-catalog` acrescenta tipos e metadados específicos. Tema usa APIs nativas e pode ser substituído sem mover o banco.

```
Leitor -> WordPress/PHP -> tema SSR -> MySQL local
Redação -> wp-admin/Gutenberg -> revisão/publicação -> MySQL + mídia
Automação futura -> HTTPS -> API editorial v1 -> rascunho
eCalculo futuro -> outra instalação editorial + banco/credenciais próprios
```

Não é um frontend Next.js/headless em produção: um segundo processo obrigaria validar quotas, roteamento, revalidação e compartilhamento de mídia sem necessidade nesta fase. O mesmo CMS pode atender um consumidor headless futuramente de forma independente. Sem worker residente, cache remoto ou banco externo. [Comparativo e gates do plano](docs/arquitetura-cms.md).
