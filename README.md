# Gameshow | prévia editorial
**Nome provisório** para um portal brasileiro de videogames. Uma revista digital sobre jogos, tecnologia e preservação, com um Retro Lab dedicado a patches, homebrew e projetos da comunidade. Não há marca definitiva nem portal publicado.

## O que roda hoje
- Capa, matéria, arquivos e busca em HTML no servidor, em tema WordPress original. Menus, categorias e conteúdo são operados pelo WordPress, não pelo Git.
- Retro Lab com ficha, URL oficial, estado de evidência e filtros de plataforma/tipo; base de jogos e personas.
- Editor e mídia nativos do WordPress, REST editorial paginada, criação autenticada de rascunhos e proteção contra reenvio duplicado. Publicação no CMS atualiza capa e RSS sem deploy, testado em banco local.
- Tecnologias: PHP, WordPress e MySQL/MariaDB; Node apenas para testes, não no host. Sem aplicativos pagos, servidores externos, VPS ou alterações no eCalculo.

## Rodar localmente
Instale WordPress em um banco descartável MySQL/MariaDB e use PHP suportado. Copie `wp-content/plugins/gs-editorial-core`, `wp-content/plugins/gs-game-catalog` e `wp-content/themes/gameshow` para os diretórios correspondentes da instalação WordPress. Ative ambos os plugins e o tema; atualize os links permanentes. Não versionar `wp-config.php`, uploads, banco ou segredos. A prévia fica restrita a loopback e sem indexação; para staging autorizado, exigir autenticação de acesso além de noindex. Consulte os [testes](docs/testes-e-homologacao.md) para instalar dados de demonstração e repetir os ensaios.

## Leituras
[Constituição](CONSTITUTION.md) · [roadmap](ROADMAP.md) · [arquitetura](ARCHITECTURE.md) · [CMS e Hostinger](docs/arquitetura-cms.md) · [auditoria do mercado](docs/auditoria-concorrentes.md) · [design](docs/design-system.md) · [segurança](SECURITY.md)

As funções avançadas listadas no roadmap ainda não estão disponíveis. WordPress é uma dependência externa GPL; seu código não é copiado para este repositório. Direitos de marca e escolha de licença para distribuição pública do projeto devem ser tratados separadamente antes do lançamento.
