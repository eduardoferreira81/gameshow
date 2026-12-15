# Foco editorial da imagem

Na Biblioteca de Mídia, abra uma imagem e preencha **Foco horizontal** e **Foco vertical**. Informe inteiros de 0 a 100. Horizontal: 0 esquerda, 100 direita. Vertical: 0 topo, 100 base. Limpe ambos para voltar a (50, 50). Entradas inválidas mantêm **as duas** coordenadas anteriores. O modal de compatibilidade do WordPress pode não mostrar o erro do plugin; reabra a imagem para conferir os valores gravados.

O núcleo guarda o par em metadado privado do anexo (*não* na fonte da imagem nem no tema). O contrato PHP `\Gameshow\Editorial\attachment_focal_point($attachment_id)` devolve `['x' => int, 'y' => int]`, ou centro se ausente, inválido ou não for imagem. Um consumidor EditorialImage pode, então, aplicar os dois percentuais normalizados à posição de recorte. O v0.3 estático não é modificado; nenhuma mudança visual no portal ocorre só com este plugin.

Teste no PHP/WordPress/MariaDB local pelo manipulador nativo de gravação da Biblioteca de Mídia:

```sh
GAMESHOW_DISPOSABLE_DB=yes wp eval-file wp-content/plugins/gs-editorial-core/tests/image-focus.php --skip-themes
```

O teste cobre os extremos 0/100, reapresentação do dado salvo, permissão do objeto, rejeição de par incompleto ou inválido, anexos não imagéticos e volta ao centro. Não prova recorte/tamanho efetivo no navegador nem hPanel.
