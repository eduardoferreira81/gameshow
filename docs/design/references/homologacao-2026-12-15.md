# Next Level v0.2 — auditoria visual, 15/12/2026

Produção anterior: `171421f` e SHA-256 de index `4a3a16c3d286bf5673291839ddac34f3256d324f702d46536f12819c2830899b`. Root e index 200; /retro-lab/, /wp-json/ e /wp-login.php 404. A homepage WordPress do PR #4 não estava na publicação; não era cache obsoleto.

Produção em homologação: [PR #5](https://github.com/eduardoferreira81/gameshow/pull/5), merge `14c6eea5fe5b7ccf33cbd42bae9c8889980cb5a3`, SHA-256 de index público `39228b637d8602a80c535bccd7f953db60fe1a0795ab0ec25d4fedf4fff581ae`. [Prévia](https://enchanted-white-hippopotamus-04.hostingersite.com/) e [catálogo](https://enchanted-white-hippopotamus-04.hostingersite.com/design-system/). A árvore anterior permanece recuperável revertendo o PR. Nenhuma instalação WordPress, ativação comercial, configuração de hospedagem, compra ou coleta de e-mail.

No [CI com capturas](https://github.com/eduardoferreira81/gameshow/actions/runs/49462302339), o build reproduzível, 27 rotas, links e 40 cenários Chromium passaram. Capa e dobra nas 12 combinações, internas em 390/1440. Sem violações axe no escopo de tags testado. Capturas diretas da URL pública em 390 e 1440 ambos os temas com HTTP 200, sem overflow, mídia carregada e preferência de tema persistente. Cópia original permanece neste ramo documental, não como ativo da publicação. Em relatório visual direto ao proprietário: A antes/depois; B header; C hero; D reviews/notícias; E Retro Lab; F complementares/rodapé; G temas; H viewports.

| Critério | Nota | Justificativa |
| --- | ---: | --- |
| Fidelidade | 25/30 | Malha, ordem, CTAs e geometria recompostos; arte licenciada e densidade final distintas. |
| Composição | 14/15 | Hierarquia e alinhamentos validados; espaços variam por mídia e conteúdo. |
| Design System | 13/15 | Camadas canônicas; inventário e convergência WordPress ainda parciais. |
| Identidade cromática | 10/10 | Azul-violeta/lima e temas sem neutralização da identidade. |
| Tipografia | 9/10 | WOFF2 local, Inter e Barlow; marca provisória não idêntica. |
| Mobile | 9/10 | Sem overflow/foco perdido no escopo; físico não testado. |
| Escuro | 4/5 | Fundo, superfícies e hierarquia independentes; auditoria mais ampla pendente. |
| Acessibilidade visual | 4/5 | Foco/alvos e axe testados; não certificação e sem leitor de tela. |
| **Total** | **88/100** | Abaixo da meta 90; não é aprovação. |

Métricas rápidas em loopback: LCP inicial 44–92 ms e CLS observado até 0,0045 na homepage. Sem rede móvel emulada, INP medido, CrUX ou RUM. Hero e demais mídias têm atribuição visível via Créditos; sem reuso da referência. Dados editoriais são demonstrativos e noindex. MySQL e WordPress na Hostinger ainda não homologados. O ramo `cms/review-facts` contém versão testada em WordPress/MariaDB local. Próximo: convergir renderizadores com o DS, completar estados e instalar/validar o CMS real no MySQL já contratado antes de estreia editorial.