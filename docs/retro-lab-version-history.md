# Histórico de versões do Retro Lab

No editor de um projeto, abra **Histórico de versões do Retro Lab**. Cada entrada registra versão, data ISO (opcional), fonte oficial HTTPS, licença informada e mudanças. A ordem é a do formulário; versão é obrigatória e não pode repetir na mesma ficha. Há até 12 entradas por projeto neste recorte. Não atribua a uma edição os direitos ou resultados de teste de outra. Ausência de licença não significa autorização.

As entradas são armazenadas em metadados próprios do projeto, sem mudar a versão corrente e sem criar publicações independentes. A seção de histórico acompanha a publicação da ficha: aparece em fichas publicadas sem proteção de senha (ou abertas com senha válida), mas não na API REST pública nativa. A classificação de evidência da ficha não é uma verificação de cada edição. O editor controla as alterações; o WordPress controla a publicação.

## Validação local

Na instalação descartável de WordPress com MariaDB/MySQL, com plugins e tema do Gameshow ativos:

```sh
GAMESHOW_DISPOSABLE_DB=yes wp eval-file wp-content/plugins/gs-game-catalog/tests/project-history.php --skip-themes
```

O teste grava um projeto fictício; confronte o ID retornado no HTML da ficha, depois proteja a ficha e confira que a URL de referência não aparece sem a senha. A base deve ser descartada ao final. Testado no MariaDB 11.8.9 com PHP 8.4, sem homologação no hPanel. Não há importação, paginação de histórico, publicação autônoma, ou alteração de outros portais.
