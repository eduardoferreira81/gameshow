# Navegação administrável (homologação)

A migração 016 cria um histórico por instalação para o cabeçalho. No
painel de homologação, apenas administradores com sessão e token CSRF
podem carregar ou salvar o menu. Cada gravação registra a conta, a
revisão, a ordem e o horário. Duas gravações que partem da mesma versão
não se sobrescrevem: uma vence e a outra precisa recarregar.

A lista aceita apenas áreas internas cadastradas no portal, sem URLs ou
rótulos arbitrários. As duas variações do cabeçalho leem a mesma ordem.
Ocultar uma seção do menu não a despublica. Busca, marca e rodapé não são
alterados. Quando a dependência opcional é ativada no servidor de
homologação, a mudança aparece na próxima requisição sem deploy. Sem
essa configuração, a prévia pública existente permanece estática.
A configuração padrão só se aplica a uma instalação sem revisões, nunca
a uma falha de leitura do banco.

O mesmo formulário permite restaurar uma das doze revisões anteriores
listadas ou o menu original. A confirmação cria outra revisão, preserva
a atual no histórico e bloqueia restauração sobre uma edição concorrente.
O painel exibe seções e número da revisão, sem expor o identificador da
conta. Não altera o banco nem ativa o painel na Hostinger. Destaques da
homepage e gestão do rodapé continuam no escopo da rodada.
