# Next Level: contratos compartilhados e homologação

O portal React SSR serve o catálogo em `/design-system/`. O HTML de prévia original continua como referência de migração; o catálogo novo usa a mesma infraestrutura do portal e a identificação provisória configurável. Não é uma nova proposta visual.

## Caminho de adoção

| Contrato | Fonte | Uso |
|---|---|---|
| Paleta, tipografia, espaçamento, dimensões, motion e geometria | `wp-content/themes/gameshow/design-system/tokens.css` | Valores primitivos e escalas compartilhados. |
| Papéis claro/escuro | `themes.css` | Fundo, superfície, texto, ação, borda, foco e estados; a preferência do sistema funciona mesmo sem JavaScript. |
| React SSR | `design-system/primitives.mjs` | Layout por Box/Container/Grid/Stack/Inline; escala por variantes; Text/Heading/Icon/Divider, ações, formulários, feedback e navegação. |
| Catálogo | `design-system/catalog.mjs` | Exemplos não gravam resultados. Veja o comportamento, não copie o HTML renderizado. |
| Comportamento opcional | `primitives.js` | Abas, foco em diálogos e tooltip. A lista de seções e os painéis das abas seguem disponíveis sem JavaScript. |
| Padrões públicos | `components.css`, `layouts.css`, `editorial-section.css`, `editorial-article.css` | Seções, artigos, guia, review, Retro Lab e cards; várias instâncias ainda vêm do HTML de prévia rastreado. |
| Estilos administrativos | `admin-console-panel.css` | Base visual do piloto protegido; incorporar os contratos compartilhados ao criar controles. |

### Uso e anti-exemplos

- `Button`: secundário para voltar/cancelar; perigo para ação destrutiva; use `type="submit"` somente em formulário. Não dependa de cor para diferenciar consequências. Mostre mensagem de status textual para carregamento e resultado.
- `Input`, `Textarea`, `Select`: identificador único, rótulo visível e descrição dinâmica de ajuda/erro. Nunca substitua rótulos por placeholder. Use a validação do servidor mesmo quando o navegador bloqueia entradas inválidas.
- `Dialog` e `Drawer`: identificação acessível e fechamento nativo pelo teclado. Não use para esconder informação que precisa estar disponível sem script. Confirmações destrutivas exigem decisão e regra de negócio explícitas.
- `Tabs`: títulos curtos, setas, Home e End mudam a aba; Tab entra no conteúdo. Não use para substituir navegação entre rotas.
- `Tooltip`: apenas informação complementar, exibida também pelo foco; Esc descarta. Nunca use para uma exigência essencial.
- `DataTable`: legenda que explica o conjunto, cabeçalhos de colunas e opcionalmente de linha. O contêiner aceita foco para navegar quando a tabela excede a largura. Não use tabela para disposição de formulário.
- `Alert`: informe o que mudou e o próximo passo. Use aviso dinâmico apenas quando necessário; não atribua papéis de anúncio a toda seção.
- Exemplos de `Badge`, `ErrorState`, `EmptyState` e `Skeleton` representam casos distintos. Não apresente a recuperação como concluída antes da resposta do servidor.

### Comparação visual e limites

A suíte via Chromium usa a rota SSR real e exercita estados, foco, ambos os temas e ausência de transbordamento em 360, 390, 768, 1024, 1440 e 1920 px. A auditoria axe de controles renderizados acontece em 390/1440, claro/escuro; capturas são artefatos de homologação. `python3 scripts/verify-next-level.py` verifica a disciplina de tokens e breakpoints; não pressuponha que isso valida arte ou todas as interações. A verificação de pseudoelementos, animação, leitor de tela real, navegadores adicionais e contraste sobre cada imagem editorial ainda requer inspeção específica. Somente o proprietário homologa aderência artística.

### Reprodução

Com o SSR de prévia em execução e Chromium instalado:

```sh
GS_TEST_URL=http://127.0.0.1:43331 \
GS_DS_EVIDENCE=/tmp/gameshow-react-captures/design-system \
node scripts/test-design-system.cjs
```

O fluxo de CI `React SSR and editorial SQL` faz a mesma validação. Não acessa a Hostinger, não cria credenciais e não altera conteúdo editorial.
