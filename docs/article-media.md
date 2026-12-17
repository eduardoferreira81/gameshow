# Acervo editorial da mesa de matérias

O acervo experimental é compartilhado pelo CMS e independente da linguagem
visual do portal. Não está habilitado na produção. A migração 011 é aditiva
e separa a cota, os arquivos normalizados, a auditoria e a capa de cada
revisão imutável. Não usa o document root, URLs buscadas pelo servidor nem
serviço externo. Os originais recebidos não são retidos.

## Contrato

- `createArticleMedia(pool,{siteId})` exige sessões válidas do CMS. Editores
  e administradores podem importar; editores, publishers e admins podem
  consultar. A liberação exige publisher ou admin diferente do autor do upload.
- Entrada: PNG, JPEG ou WebP, até 4 MiB, 12 megapixels e 8192 pixels de lado.
  O envio deve ser validado antes de reservar memória no HTTP; a origem é
  metadado HTTPS e nunca é baixada. SVG, conteúdo remoto e imagens animadas
  identificadas pelo decodificador não são aceitos.
- `sharp` decodifica e converte em WebP normalizado, sem EXIF, com orientação
  aplicada. A imagem principal tem até 1600 px no maior lado (2 MiB no
  máximo); a miniatura, até 480 px (512 KiB). Há um trabalho de conversão por
  processo, e cada conversão possui um limite de processamento.
- Cota inicial: 120 itens e 32 MiB de bytes normalizados por site. Dois envios
  nunca contabilizam fora da transação que trava a linha de cota. Uma remoção
  libera a cota somente para mídia não aprovada e não referenciada; revisões
  que a utilizaram preservam seu histórico.
- Alt, crédito, licença e fonte são obrigatórios. Legenda é opcional; foco é
  um par de inteiros 0–100. O editor deve comprovar a licença antes da
  aprovação; um código selecionado não é prova de autorização. Não registrar
  URLs assinadas, credenciais, dados pessoais ou recursos de origem privada.
- Criar uma referência com `writeArticleRevisionImage()` após inserir a
  revisão, na mesma transação. `articleRevisionImageId()` permite copiar a
  referência para nova revisão ou restaurar a de uma revisão anterior. A
  publicação exige aprovação na mesma transação; um ativo aprovado sem
  matéria publicada permanece privado. Arquivar a última matéria em uso
  oculta a mídia; retirar o ativo oculta-o imediatamente.
- A camada HTTP deve responder com `Content-Type: image/webp`,
  `X-Content-Type-Options: nosniff` e `Cache-Control: no-store` para que
  mudanças de visibilidade sejam observadas. Não publicar uma URL de
  prévia, o identificador de sessão ou bytes de rascunho em feeds.

## Evidência e pendências

A integração usa uma base descartável, autenticação real, a migração oficial
e um arquivo sintético. Cobre dimensões, ausência de EXIF na saída,
metadados obrigatórios, extensão lógica e arquivo truncado, acesso entre
sites, separação de funções, vínculo por revisão, publicação/arquivamento,
auditoria, retenção e cota. Não testes de produção.

A dependência nativa `sharp 0.35.6` carrega em Node 24 em Linux no ambiente
de teste. Ainda falta comprovar no plano real, antes de qualquer ativação:
instalação do binário nativo, consumo e concorrência junto ao login,
`max_allowed_packet` suficiente, espaço e política de backup, restauração
preservando metadados, cota, hashes e bytes. Os limites lógicos não substituem
a monitoração da ocupação física do banco. Essa migração não deve ser
aplicada automaticamente na inicialização.
