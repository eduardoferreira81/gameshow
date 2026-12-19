# Estúdio editorial

## Edição

O editor usa Tiptap e mantém um documento JSON com uma lista restrita de elementos. O texto continua entre parágrafos e permite selecionar trechos, aplicar negrito, itálico, sublinhado e links, além de títulos, listas e citações. Não há controles de fonte, cor ou tamanho.

Arraste uma miniatura autorizada da biblioteca para o texto ou clique nela para inserir no cursor. Imagens podem ser movidas pelo próprio editor. No celular, segure o botão Arrastar e mova até o indicador de posição, ou use Subir e Descer para mover um bloco por vez. Legenda e texto alternativo são editáveis. O seletor oferece edição, edição com prévia e prévia, com simulação de celular. A prévia representa a estrutura do conteúdo e pode variar em relação ao tema público.

## Organização

A navegação agrupa as áreas por finalidade, oferece busca e se recolhe em telas menores. As telas compartilham estilos de campos, estados, avisos e cartões. A interface mantém os controles de acesso e os fluxos editoriais existentes.

## Reutilização

- `editor/document.mjs` define e valida o formato portável e os links permitidos.
- `editor/browser.js` integra o editor à biblioteca de mídia e aos campos do formulário.
- `editor/render.mjs` converte o documento validado em elementos React.
- `editor/entry.js` expõe a montagem no navegador. Execute `npm run build:editor` para gerar o arquivo estático.
- `wp-content/themes/gameshow/design-system/newsroom.css` reúne os estilos do espaço administrativo.

Para integrar em outro projeto, forneça os campos do formulário, a lista de mídia autorizada e o resolvedor de imagens do renderizador. Preserve a validação no servidor e as verificações de autorização de mídia. O gerenciamento de usuários, persistência e aprovação continuam específicos da aplicação.

Matérias antigas permanecem legíveis. Ao editar uma matéria antiga, o conteúdo simples é convertido para o documento. Traduções existentes continuam usando seu fluxo de texto próprio e não herdam automaticamente a formatação do documento original.

## Verificação

Execute `npm test`, `npm run build` e `node scripts/test-premium-themes.cjs` com Chromium disponível. A integração SQL é verificada separadamente pela suíte de MySQL no GitHub Actions.
