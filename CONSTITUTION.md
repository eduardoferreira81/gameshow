# Constituição editorial e técnica
Gameshow é o codinome, não a marca aprovada. O portal existe para informar em português brasileiro, preservar a memória dos videogames e documentar o trabalho das comunidades com rigor. A personalidade vem do projeto editorial, não da imitação de revistas, lojas ou personagens existentes.

1. Toda afirmação material precisa de fonte identificável. Rumor, relato de autor, verificação documental e teste próprio são estados diferentes.
2. Não inventar testes, julgamentos de gameplay, depoimentos, entrevistas ou interação presencial. Identificar personas fictícias e manter responsabilidade humana na redação.
3. Usar somente mídia original ou com direitos documentados. Não hospedar ROMs comerciais não autorizadas. Não reproduzir layouts, marcas ou ilustrações de referência.
4. Publicação e manutenção de conteúdo não exigem Git, recompilação ou deploy. O núcleo editorial é separado dos dados de games; futuras instalações do eCalculo usam bancos, mídias, usuários e credenciais independentes.
5. Produção cabe no plano atual da Hostinger: PHP suportado e MySQL da conta (MariaDB compatível, se oferecida pelo provedor), sem PostgreSQL, MongoDB, banco externo, VPS ou serviço pago obrigatório. Node pode ser ferramenta de teste local; não é dependência de produção.
6. HTML semântico, teclado, zoom, texto alternativo, respeito às preferências de movimento e leitura móvel são requisitos. Publicidade identificada, sem deslocamentos, abuso ou dependência para ler o conteúdo.
7. Prévia e dados sintéticos não são indexáveis nem devem ir a produção. Código, decisão de marca e ato de publicação são distintos. Despesas e mudanças de infraestrutura dependem de autorização.
8. Nenhuma homologação sem evidência. Documentar premissas, defeitos, correções e cenários não testados. Não expor perfis, tokens, segredos ou rascunhos em Git.

## Continuidade e apresentação
9. A cada etapa, inspecionar, testar, corrigir, registrar evidências, versionar e retomar pela próxima tarefa independente. A autonomia usa ciclos agendados em vez de prometer processo residente. Deixar ponto de retomada reproduzível no roadmap. A escolha da marca e da identidade definitiva continua com o proprietário.
10. Um único Design System versionado governa a apresentação: tokens primitivos, semânticos e de componentes, catálogo interno, variações editoriais limitadas e componentes para as páginas públicas. As interfaces administrativas a desenvolver usarão núcleo neutro e extensões do portal, sem transformar o WordPress inteiro em um painel de identidade gamer.
11. Não introduzir estilos em templates, cores/dimensões arbitrárias, componentes duplicados ou breakpoints por página. Evoluir o DS antes de usar qualquer nova regra visual. Exceções precisam de justificativa, escopo e teste. O lint no PR barra os padrões suportados.
12. Claro e escuro são experiências equivalentes, com preferência do sistema, seleção persistida antes de pintar, indicação acessível e mesmos fluxos. A auditoria contínua combina inspeção real, regressão automatizada, teclado, legibilidade móvel, movimento reduzido e referência WCAG 2.2 AA. Testes parciais não equivalem a certificação.
13. A `main` está vinculada à publicação automática na Hostinger. Enquanto o banco não estiver disponível, somente mudanças independentes de banco podem abrir caminho para a `main`. O laboratório interno e os dados de demonstração nunca entram no deploy público. Não mexer no eCalculo ou na hospedagem por efeito colateral.

### Next Level e publicação gradual
A direção preliminar Next Level dá prioridade à imagem editorial, azul-violeta profundo, superfícies de leitura neutras, verde-lima nas ações, recortes pontuais e notas circulares. O arquivo do proprietário é referência de composição, não fonte de ativos para redistribuição. A escolha da direção não aprova automaticamente marca, material de terceiros ou a homologação visual definitiva. As propostas anteriores são preservadas apenas como histórico. As variantes editoriais e a apresentação do CMS devem compartilhar os tokens e componentes aplicáveis, sem impor a estética Gameshow a outra instalação.
