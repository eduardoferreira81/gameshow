# Nota e plataformas da review

Na edição de uma matéria WordPress, use a categoria de slug `reviews`, informe a nota em **Nota da review** e selecione somente as **Plataformas** efetivamente avaliadas. A nota aceita zero a dez com uma casa decimal, vírgula ou ponto. Um campo vazio remove a nota; entrada inválida preserva a anterior. Apenas usuário com permissão de publicação e edição da matéria pode gravar a nota.

A nota editorial não vem do título ou da categoria, e não recebe adjetivo automático. A nota fictícia continua isolada nas matérias de demonstração da prévia privada. A interface pública mostra nota e plataformas somente para reviews publicadas sem senha. O catálogo usa a mesma taxonomia de plataformas, sem associar automaticamente os termos de um jogo a uma review.

Verificação no WordPress + MariaDB descartável (plugins ativos):

```sh
GAMESHOW_DISPOSABLE_DB=yes wp eval-file wp-content/plugins/gs-game-catalog/tests/review-facts.php --skip-themes
```

Inspecione o ID retornado no HTML da matéria com o tema Gameshow e confirme que nota/plataforma aparecem. Proteja a matéria com senha e confirme a ausência da nota sem autenticação. Não infira desta validação aprovação de produção, nota de usuários, indicação para compra ou compatibilidade.
