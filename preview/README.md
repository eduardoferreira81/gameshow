# Homologação visual Gameshow

O arquivo full-preview.html.gz contém a prévia HTML completa, com CSS, JavaScript e imagens incorporados. A versão é servida em / e /homologacao/ nesta branch para validação visual. A descompressão pode ser feita com gzip -dc full-preview.html.gz > full-preview.html.

A prévia usa os dados demonstrativos do pacote original. A navegação interna utiliza esses dados locais. O CMS e as rotas de API existentes continuam disponíveis diretamente em /redacao/ e nas respectivas rotas do servidor. O serviço MySQL permanece configurado como antes.

A integração com os dados reais do CMS e a verificação das rotas diretas devem ser concluídas antes de promover esta apresentação à página inicial pública da main. Não integrar esta branch à main antes da aprovação visual.
