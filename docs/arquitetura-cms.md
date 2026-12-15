# CMS e hospedagem
Consulta documental em 14/12/2026 (Brasília). A função de um plano na documentação pública não demonstra que a conta existente tem o mesmo plano, limites ou geração. Nenhum login, deploy ou ajuste do hPanel foi efetuado.

| Opção | Por que adotar ou não |
| --- | --- |
| WordPress (GPL), tema SSR + API editorial | Caminho escolhido. PHP + MySQL/MariaDB suportados oficialmente; editor, mídia, rascunho, revisão, agenda, permissões e revisões nativos. Tema não usa construtor pago. API separada torna o WordPress também utilizável como headless. Manutenção: atualizações, superfície de plugins reduzida, testes e backups da instalação inteira. |
| Payload | Fora da arquitetura: não há adaptador MySQL oficial documentado. Integração comunitária adicionaria manutenção e risco não autorizados. |
| Directus | Suporta MySQL/MariaDB em configuração documentada, oferece modelagem e APIs; exige serviço Node operacional e auditoria dos termos atuais. Documentação indica MSCL e limites do Core (inclusive assentos, coleções e flows), não presumir gratuidade irrestrita nem suporte no plano privado. |
| Strapi | O núcleo Community MIT pode usar MySQL, mas exige processo Node persistente; Releases, Content History, Review Workflows e Audit Logs não devem ser assumidos como gratuitos nessa edição. Não é troca direta do fluxo requerido no plano atual. |
| CMS próprio | Escopo de segurança e manutenção desnecessário enquanto o WordPress atende ao núcleo. Código próprio apenas para contratos e catálogo que não existem no core. |

## Gates da Hostinger
- Confirmar em **hPanel → plano → detalhes**, antes de qualquer staging: espaços e headroom, PHP suportado, versão real do serviço MySQL (MariaDB no catálogo do provedor), número de bancos, conexões, espaço/inodes de mídia e limites de cron. Isso é verificação pendente, não requisito de compra.
- Hostinger documenta Node.js em planos Web/Cloud atuais; a oferta do assinante não foi inspecionada. Next em modo estático não resolve publicação dinâmica sozinho. SSR Next, processo persistente gerenciado e limites de concorrência somente se comprovadamente necessários e compatíveis. Não dependemos deles.
- Usar conexão MySQL fornecida no hPanel, sem usuários compartilhados entre sites. Mídia em `wp-content/uploads`, fora da árvore versionada e com cópia offsite **quando** houver destino aprovado; testar permanência após atualização do tema. Não exigir S3.
- O WordPress agenda nativamente; staging deve testar cron gerenciado sem tráfego. Cache de páginas, se habilitado, precisa purgar publicação, edição, despublicação e agenda incluindo capa, arquivo, XML e RSS. Prévia autenticada não deve ser partilhada por cache. O teste local sem cache não homologa LiteSpeed.
- Ensaio obrigatório em instalação autorizada isolada: editar no admin e ver HTML/RSS/XML atualizado sem deploy; restaurar DB/mídia para instalação descartável e confrontar contagem e hashes. Sem mexer no eCalculo.

Fontes primárias: [Hostinger: Node](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/), [limites Node](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/), [limites dos planos](https://www.hostinger.com/support/10717644-new-web-and-cloud-hosting-limits-at-hostinger/), [servidor/cron](https://www.hostinger.com/support/which-server-capabilities-are-supported-at-hostinger/), [WordPress: requisitos](https://wordpress.org/about/requirements/), [Payload: banco](https://payloadcms.com/docs/database/overview), [Strapi: bancos](https://docs.strapi.io/cms/configurations/database), [Strapi: planos](https://strapi.io/pricing), [Directus: configuração](https://directus.io/docs/configuration/database), [Directus: licença](https://directus.io/bsl).
