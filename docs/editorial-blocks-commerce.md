# Blocos editoriais e comércio

## Editor

Na edição de matérias, use **Inserir bloco** na barra do editor. Imagens individuais continuam disponíveis na biblioteca lateral. Galerias usam imagens cadastradas; vídeos exigem uma permissão de incorporação vinculada ao endereço original. Tabelas de preços e blocos de compra usam ofertas cadastradas. Comparações de edições, matérias relacionadas e destaques podem ser inseridos entre parágrafos.

O CMS valida o documento e a revisão antes de publicar. Créditos são obtidos da biblioteca. A retirada de uma autorização ou oferta pode remover o bloco da página pública. As versões traduzidas mantêm o texto traduzido disponível, sem reproduzir automaticamente os blocos estruturados do original.

## Cadastros

Em **Comércio editorial**, administradores e editores-chefes podem cadastrar ofertas e permissões de vídeo. Informe a fonte do preço, data de consulta, loja e moeda. Use validade quando aplicável. Marque afiliado quando houver comissão. O parâmetro de atribuição deve corresponder ao aceito pela loja. Registre a comprovação e as condições de incorporação de vídeos.

Na biblioteca de mídia, registre titular, origem, crédito, licença e prova. Para materiais promocionais, registre também a política de uso. As autorizações existentes permanecem sujeitas à verificação editorial.

## Métricas

A migração aditiva 009 cria a tabela de cliques. A coleta fica desativada por padrão. Para habilitá-la, configure `GAMESHOW_COMMERCE_TRACKING=yes` no servidor editorial depois de revisar a política de privacidade e as condições dos parceiros. Os cliques não armazenam IP ou agente do navegador. Quando configurado para uma oferta de afiliado, o parâmetro recebe um identificador aleatório do clique.

O relatório mostra cliques, conversões conciliadas e comissões por moeda. A conciliação é manual e exige ID do clique e comprovante. Não há integração automática com redes de afiliados. Defina uma política de retenção dos registros antes de ativar a coleta.

## DOT

O worker pode sugerir blocos relevantes com referências ao catálogo publicado. Referências desconhecidas são descartadas. A publicação continua exigindo revisão humana e verificação das permissões. O DOT não cria ofertas ou autorizações.

## Verificação

Execute `npm run build:editor`, `npm test` e `node --test cms/*.test.mjs`. O teste visual `node scripts/test-editorial-blocks.cjs` requer Chromium instalado pelo Playwright ou indicado em `CHROMIUM_PATH`. Os testes de integração SQL requerem banco MySQL descartável configurado para os testes.
