# Console Library 2.0 — primeira fatia operacional

## Diagnóstico de produção

Antes da mudança, em 15 de dezembro de 2026, a vitrine, os hubs e as fichas
de Saturn e Nintendo 64 retornaram HTTP 200 com SSR na Hostinger. Inspeção
e capturas de todas as cinco rotas em 1440 × 900 claro e 390 × 844 escuro:
a vitrine tinha sete fotos, não tinha busca nem filtros, e os hubs
apresentavam uma categoria editorial cada. A ordem era fixa. As fichas
tinham história breve, especificações, jogos, vendas/remessas e fontes.
Quase todas as fotos já tinham alfa, mas a fonte Dreamcast era JPEG opaco.

## Comportamento

- Busca, fabricante, geração, período de primeira estreia, tipo de
  plataforma, ordenação e paginação combinam-se em `GET /consoles/`.
  A URL preserva os parâmetros, e parâmetros desconhecidos não são enviados
  em novas navegações. O formulário funciona por teclado sem JavaScript.
- Em prévia, os dados auditados dos sete consoles vêm do catálogo Git.
  Não há alegação de leitura nem gravação no MySQL da Hostinger.
- O adaptador MySQL da migração 004 usa a mesma consulta tipada quando
  configurado em ambiente editorial. Valores são parametrizados; só
  consoles publicados naquele site entram na grade; a ficha SQL mostra
  modelos, dados técnicos com confiança e procedência, e imagens
  verificadas. O teste descarta o banco local ao concluir.
- As 7 fotografias grandes e as 7 pequenas tiveram alfa real verificado.
  A versão PNG da foto de Dreamcast é do mesmo autor e mantém CC BY-SA
  3.0. Redimensionamento WebP não deforma o original nem apaga o objeto.
  A escolha de fotos segue o crédito e o hash do manifesto. A escala e
  o ponto focal da mídia SQL ficam registrados; a edição gráfica dessas
  propriedades ainda não está habilitada.
- Saturn é a referência editorial inicial: contexto de 1994, arcades,
  trajetória, ficha com território/modelo, catálogo comentado, acessórios
  e variantes documentadas, dados de remessas com data e escopo.
  Não houve publicação de capas sem comprovação de licença.

## Limites do ciclo

Ainda não é um CMS de consoles operacional: não existe cadastro público
de dados, biblioteca de upload, galeria de jogos ligada a fichas próprias,
nem lançamento editorial. O leitor SQL não é fonte padrão da prévia e
o painel público permanece fechado. Próximas fatias: cadastro protegido da
ficha Saturn, fontes por fato no CMS, modelos/revisões e jogos normalizados,
validação de assets/escala no servidor, inventário dos 18 consoles, backup
e ensaio de publicação sem deploy com MySQL real. Manter noindex.

## Evidências automatizadas

Testes SSR cobrem consulta, filtros combinados, contagem, página seguinte,
resultado vazio, retorno a partir da ficha e recusa de filtros duplicados
ou inválidos. Chromium verifica seis larguras e dois temas, fotos
decodificadas e alfa em canvas, teclado, URLs de filtro e ausência de
overflow. O axe é executado nas vistas representativas. A integração SQL
de Saturn verifica resultado publicado, pausa após arquivamento,
separação entre instalações, specs com valor/unidade/fonte e filtros reais.
