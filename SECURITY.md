# Segurança
Ainda não homologado para produção. Não expor prévias locais à internet. Em staging exigir HTTPS e proteção de acesso por autenticação de ambiente, além de noindex. O tema não é uma camada de autenticação e robots não é controle de acesso. Nenhum segredo, dump, upload ou acesso de cliente deve ir para Git.

Use WordPress e PHP mantidos. Separe autor, revisor, editor e administrador por capacidades do WordPress; para automação use conta mínima, credencial revogável e TLS ([Application Passwords](https://developer.wordpress.org/advanced-administration/security/application-passwords/)). O contrato inicial não publica automaticamente. Revisar permissões por objeto, mídias permitidas e tamanho de upload; bloquear executáveis, arquivos arbitrários e HTML perigoso. Verificações de origem e revisão de direitos permanecem humanas.

O diário editorial completo, política de retenção/auditoria, backups/recovery, ações administrativas com nonce, notas de revisão e media upload automatizado ainda exigem testes próprios antes de acesso externo. Nenhuma proteção da hospedagem será desligada. Registre falhas sensíveis por canal privado, sem dados pessoais e sem divulgar segredo.
