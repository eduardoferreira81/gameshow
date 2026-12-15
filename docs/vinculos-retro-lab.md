# Retro Lab · vínculos editoriais
Uma matéria pode apontar para uma ficha publicada do Retro Lab. No editor WordPress, o grupo **Retro Lab** apresenta um seletor com até 100 fichas publicadas, além da ficha já vinculada se ela estiver fora da lista. A relação usa o identificador do registro, não nome ou slug. Renomear e alterar a URL de uma ficha não desfaz o vínculo.

Na leitura pública, a matéria exibe **No Retro Lab** e a ficha exibe até seis **Matérias relacionadas**. Os dois lados verificam publicação e ausência de senha. Um artigo ou projeto ocultado deixa de aparecer para o visitante, sem apagar o vínculo armazenado. Nenhum campo novo de escrita foi aberto na API pública. A escrita pelo editor exige nonce, permissão de editar a matéria e tipo de conteúdo válido; interrupções via autosave/revisões não sobrescrevem a seleção.

## Evidência
- PHP 8.4.27, WordPress 7.2, MariaDB 11.8.9: entrada inválida, assinatura inválida, assinante, alvo em rascunho ou de outro tipo, publicação e retirada, ID após renomear, senha e remoção da relação conferidos com dados de teste. Execute `GAMESHOW_DISPOSABLE_DB=yes wp eval-file wp-content/plugins/gs-game-catalog/tests/editorial-links.php --skip-themes` em ambiente local descartável.
- Chromium desktop 1440×1024 e mobile 390×844: abrir a matéria a partir da capa, seguir o vínculo e conferir o retorno na ficha; manter busca, filtros, teclado, modo escuro persistente, overflow e axe da capa nos critérios do smoke já existente.
- Lint PHP e regras do DS passaram. Nenhuma alteração de paleta, formulário público, instalação remota ou deploy.

## Retomada
Ampliar a seleção com consulta paginada quando catálogo exceder 100 fichas; depois registrar fonte e histórico de versões de patches. O primeiro vínculo não permite vários projetos por matéria. Banco e cache do site Hostinger ainda precisam ser homologados em ambiente autorizado.
