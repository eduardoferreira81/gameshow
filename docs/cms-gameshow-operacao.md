# Operação do CMS Gameshow

## Ativação controlada

O portal usa Node 24, React SSR e MySQL. O painel fica em `/redacao/admin/`.
Por padrão, o CMS, os agentes e a indexação pública estão desligados.

1. Faça backup do banco, da mídia e das configurações. Teste a restauração em banco separado.
2. Configure as variáveis MYSQL_* e GAMESHOW_MODE=editorial no ambiente privado.
3. Verifique o plano com `node scripts/migrate-mysql.mjs` conforme o guia de migração existente. Para aplicar, defina GAMESHOW_MIGRATION_CONFIRM com o nome do banco e execute `node scripts/migrate-mysql.mjs --apply` após validar o destino. Nunca execute testes destrutivos no banco de produção.
4. Crie a primeira conta com `scripts/provision-cms-account.mjs LOGIN admin`. Defina GAMESHOW_ACCOUNT_CONFIRM com o nome exato do banco. Forneça a senha de pelo menos 12 caracteres exclusivamente pela entrada padrão, usando um terminal seguro. A conta não tem senha padrão.
5. Configure GAMESHOW_CMS_ORIGIN com a origem HTTPS exata, sem barra final, GAMESHOW_CMS_CSRF_KEY com pelo menos 32 bytes aleatórios em hexadecimal e GAMESHOW_CMS_ENABLED=yes. Configure GAMESHOW_MEDIA_DIR para um diretório persistente privado fora da raiz pública. Sem diretório, uploads ficam desativados.
6. Reinicie o processo Node para ler as configurações. Teste login, logout, permissões e publicação de uma matéria de homologação. O conteúdo publicado pelo CMS aparece sem novo deploy.

O administrador pode criar usuários e revogar sessões alterando o acesso. O editor-chefe aprova e publica. Para recuperação operacional, use o procedimento privilegiado de recuperação de senha existente no projeto e revogue sessões. Não há reset público por e-mail.

## Redação

Cadastre fontes com origem oficial, feed permitido e classificação. O radar consulta RSS/Atom HTTPS e limita o acesso a endereços públicos. A origem do item precisa coincidir com a fonte primária cadastrada para redigir automaticamente. Fontes de descoberta podem ajudar na identificação de pautas. Cadastre também as fontes oficiais correspondentes. Sem evidência primária, o agente não redige automaticamente.

Crie matérias no painel ou solicite uma tarefa pelo Radar. A revisão registra parecer e o editor-chefe aprova, agenda ou publica a revisão exata. Para atualizar uma matéria publicada, envie uma proposta de correção. O editor decide e a URL é preservada. Reviews exigem nota e avaliação documentada. Mídia precisa de prova, licença, crédito e texto alternativo verificados. Imagens ficam privadas até sua autorização editorial.

### Separação editorial

Autores e pessoas que editaram o rascunho não podem revisar ou aprovar a própria matéria. O revisor e o aprovador também devem ser distintos. O administrador pode registrar uma exceção de responsável único com justificativa de pelo menos 12 caracteres. O parecer, a aprovação e a exceção ficam registrados na auditoria. Editores-chefes não podem usar a exceção. Correções propostas pelo próprio responsável seguem a mesma regra na decisão.

Aprovações antigas sem identificação do aprovador precisam ser devolvidas e aprovadas novamente antes de publicar. Agendamentos antigos nessa condição são suspensos e registrados na auditoria.

O painel permite manter fontes, eventos, lançamentos, consoles, jogos, equipe, curadoria e configurações. Os formulários de registros usam JSON validado no servidor. Dados de eventos e lançamentos propostos pelos agentes ficam em rascunho até publicação humana.

## Worker e custos

Execute periodicamente `node scripts/newsroom-worker.mjs` em um agendador disponível no plano contratado, com as mesmas credenciais privadas do banco e GAMESHOW_WORKER_ENABLED=yes. Confirme o suporte a processos e cron na Hostinger antes de agendar. O processo termina após um lote. GAMESHOW_WORKER_BATCH limita o lote a 1–100. A cada execução, o worker verifica fontes e libera apenas publicações previamente aprovadas e agendadas. A pausa no painel interrompe o worker, inclusive a liberação agendada.

IA é opcional e exige autorização de custos. Sem GAMESHOW_AI_ENABLED=yes, chave e limites, não há chamadas ao provedor. Para habilitar, configure OPENAI_API_KEY, GAMESHOW_AI_MODEL e limites inteiros GAMESHOW_AI_MAX_CALL_MICROUSD, GAMESHOW_AI_DAILY_MICROUSD e GAMESHOW_AI_MONTHLY_MICROUSD. Um dólar equivale a 1.000.000 microUSD. A reserva por chamada deve cobrir o pior custo possível do modelo e dos tokens usados. As reservas são conservadoras e não substituem os limites do provedor. O painel mostra as reservas e os erros da fila. Sem autorização expressa, mantenha IA desligada.

Em Configurações, o registro editorial publicado pode habilitar autoDraft, definir maxDailyTopics, priorities, allowedSources e blockedSources. O padrão é não gerar matérias automaticamente. Para iniciar uma pauta manualmente, use Radar. A revisão por IA é apenas um parecer. Nenhum agente possui permissão para publicar.

## Indexação e operação

A prévia permanece noindex por padrão. Após homologação e autorização de lançamento, configure GAMESHOW_PUBLIC_INDEXING=yes e GAMESHOW_PUBLIC_ORIGIN com a origem HTTPS definitiva. O sitemap lista páginas públicas do CMS e exclui rascunhos. Admin e APIs permanecem privados e fora do índice. Verifique o domínio no Google Search Console e Bing Webmaster Tools.

Faça backups periódicos do banco e da mídia. Preserve segredos fora do repositório. Para reverter uma versão de aplicação, desligue o CMS e reverta o código após conferir compatibilidade com o schema aditivo. Para restaurar dados, use primeiro uma cópia isolada e valide a integridade. Teste a restauração antes de considerar a operação homologada.

## Autorizações de mídia

Na redação, abra **Autorizações de mídia** e registre titular, URL do escopo,
comprovante, condições, data de verificação e validade. A autorização deve cobrir
publicação editorial na web com anúncios para ser reutilizada. Arquive a autorização
para interromper a entrega das imagens vinculadas. Uma URL de download por si só
não comprova licença. Guarde a prova em local acessível à equipe.

Em **Mídia**, envie o arquivo autorizado e informe a URL original, crédito,
texto alternativo e autorização. Para uma permissão individual, preencha licença e
comprovante. Marque a verificação somente após conferir as condições. O editor
pode escolher capa, carrossel ou imagens entre parágrafos no formulário da matéria.

O Radar registra imagens encontradas como candidatas sem autorização. Os bots não
podem aprovar direitos nem publicar essas imagens automaticamente. A importação
do arquivo e a confirmação permanecem com o editor. A disponibilidade de uma
imagem em uma página oficial não demonstra, isoladamente, direito de reprodução.

## Assessorias e pedidos de imagens

O módulo **Assessorias** permite cadastrar contatos oficiais verificados,
preparar pedidos e autorizar o modelo de envio automático por contato.
O worker cria pedidos a partir das páginas de imagens candidatas dentro do
escopo cadastrado. Ele envia somente pedidos aprovados ou com envio automático
explicitamente habilitado. Respostas são classificadas como sugestões para
revisão humana. Nenhum e-mail concede automaticamente direitos de imagem.
Registre a autorização comprovada em **Autorizações de mídia**.

Integração opcional com Resend. Configure o domínio/remetente e a recepção
no provedor antes de ativar o worker. Defina em ambiente privado:

- `GAMESHOW_PRESS_ENABLED=yes`
- `GAMESHOW_RESEND_KEY` com chave do provedor que permita enviar e consultar a caixa recebida
- `GAMESHOW_PRESS_FROM` com endereço remetente verificado
- `GAMESHOW_PRESS_INBOX` com endereço de recebimento configurado no Resend
- `GAMESHOW_WORKER_ENABLED=yes` e modo editorial para executar
  `node scripts/newsroom-worker.mjs` periodicamente pelo agendador da hospedagem.

Sem configuração, não há envio nem leitura de e-mail. O worker registra
pedidos de entrega incerta para conciliação humana e não os reenvia
automaticamente. O módulo não instala o agendamento nem cria domínio ou conta.
A ilustração editorial genérica do artigo Mega Man é gerada por IA e identificada
como ilustração, sem se apresentar como captura oficial.
