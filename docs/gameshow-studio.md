# Estúdio editorial Gameshow

## Aparência

Em `/redacao/admin/`, abra **Aparência**. As cinco propostas são Arcade Ink,
Signal, Museum, Prism e Broadcast. Next Level continua sendo o tema inicial.
**Abrir prévia** aplica o tema apenas à navegação daquele link. **Ativar tema**
salva a escolha para o portal público e exige o papel de administrador ou editor-chefe.

As propostas compartilham os componentes do portal e cobrem cabeçalho, cartões,
páginas editoriais, catálogo e rodapé. As composições de destaque e as paletas
variam por proposta. A preferência claro/escuro continua independente.

## Idiomas

O portal aceita `?lang=pt-BR`, `?lang=en` e `?lang=es`. O seletor mantém o
idioma durante a navegação. A área **Traduções** permite cadastrar título,
resumo e texto traduzidos de uma matéria publicada. Traduções em rascunho não
aparecem no portal. Quando não existe tradução publicada, o texto original
permanece disponível e a página da matéria informa a ausência.

A interface administrativa oferece seleção de idioma para navegação e campos
principais. Mensagens operacionais e alguns campos especializados permanecem
em português. Fichas técnicas e descrições de registros ainda não possuem
traduções independentes.

## Mídia e empresas

A biblioteca exibe miniaturas e permite buscar por nome ou crédito. O editor
de matérias e a ficha de console usam o seletor visual de imagens autorizadas.
A publicação mantém as validações existentes de licença e comprovação.

**Empresas** apresenta um diretório de sugestões. O administrador pode importar
os registros ausentes como rascunhos ou cadastrar um por vez. Os endereços
precisam de conferência editorial. Consultas automáticas permanecem desativadas
até que uma fonte seja revisada e habilitada. A importação preserva registros
existentes e evita duplicar domínios já cadastrados.

## Verificação

Execute `npm run build` e `npm test`. A CI também executa os testes de
integração MySQL e o teste de navegador `scripts/test-premium-themes.cjs`.
