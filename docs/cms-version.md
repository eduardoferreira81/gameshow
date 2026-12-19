# Identificação do CMS

O cabeçalho do CMS, inclusive antes do login, mostra a versão do produto e os primeiros 12 caracteres da impressão digital dos arquivos em execução. Abra o indicador para ver o hash completo e o commit, quando disponível.

Para comparar uma instalação com os arquivos locais, execute `npm run version:build`. A impressão digital inclui código do servidor, CMS, editor, catálogo, estilos e scripts do tema e arquivos de dependências. Ela é calculada uma vez por processo. O hash muda quando esses arquivos mudam.

O commit é lido de `GAMESHOW_REVISION` ou `GITHUB_SHA`, ou do Git quando o diretório é um checkout limpo. Um arquivo ZIP pode não conter Git. Nesse caso, configure a revisão no ambiente de implantação. O hash dos arquivos continua disponível mesmo sem o commit.

O valor informado por variável de ambiente é uma identificação declarada pelo ambiente. Compare também a impressão digital para verificar os arquivos efetivos. Após uma implantação, reinicie o processo Node e abra o CMS novamente.
