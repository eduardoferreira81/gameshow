
### Recuperação operacional, sem rota pública

`scripts/recover-admin.mjs <site> <login>` usa as variáveis privadas MySQL e lê a nova senha apenas por stdin. Em terminal Bash autorizado, com ambiente já configurado, use `read -rs TEMP_PASSWORD; printf '%s\n' "$TEMP_PASSWORD" | node scripts/recover-admin.mjs <site> <login>; unset TEMP_PASSWORD`. Não coloque a senha no comando, histórico, Git ou chat. A ação exige conta ativa, troca a senha e revoga sessões numa transação auditada. Não envia e-mail nem expõe um endpoint de recuperação. O painel de consoles já usa papéis da sessão em testes isolados; a redação de notícias ainda precisa dessa integração. O processo publicado não monta o handler administrativo.

### Critério de fechamento do CMS

Concluir o CMS é provar os fluxos de ponta a ponta, não só ter tabelas ou
componentes. A homologação deve conter, para cada área, edição pelo painel,
revisão por segunda conta quando aplicável, persistência no MySQL, exibição
após publicação sem deploy e trilha de alterações.

- **Redação:** integrar notícias/guias/reviews a sessões, revisões recuperáveis,
  prévia, agendamento, catálogo e permissões; o serviço de artigos atual não
  substitui o painel completo.
- **Biblioteca:** permitir manutenção dos dados, modelos, jogos, relações e
  mídias; testar dados públicos apenas após a revisão.
- **Operação:** testar upload privado, recuperação de backup, administração
  de usuários e autorização em instalação independente. Não habilitar
  administração pública antes de validar essas proteções.
- **Hostinger:** comprovar conexão, migração, reinício e recuperação no
  ambiente real. Validação em MariaDB local ou MySQL na CI não comprova
  implantação nem disponibilidade do banco de produção.
