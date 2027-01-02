'use strict';
(() => {
 // Each line describes a module in Portuguese, English and Spanish.
 const entries={
  'Painel':[
   ['Visão geral da redação.','Overview of the newsroom.','Vista general de la redacción.'],
   ['Use os atalhos para criar matérias, abrir a mídia ou comparar temas.','Use shortcuts to create articles, open media or compare themes.','Usa los accesos para crear artículos, abrir medios o comparar temas.'],
   ['Os números resumem cadastros do CMS. Acessos ao site ficam em Estatísticas.','These counts summarize CMS records. Site traffic is in Analytics.','Estas cifras resumen registros del CMS. Las visitas están en Estadísticas.']],
  'Comércio editorial':[
   ['Gerencie ofertas, permissões de vídeo e atribuição comercial.','Manage offers, video permissions and commercial attribution.','Gestiona ofertas, permisos de vídeo y atribución comercial.'],
   ['Cadastre preços verificados e condições de incorporação antes de inserir blocos.','Register verified prices and embedding terms before adding blocks.','Registra precios verificados y condiciones de incorporación antes de añadir bloques.'],
   ['A receita exige conversão comprovada. A coleta de cliques depende da configuração do servidor.','Revenue requires a verified conversion. Click tracking depends on server configuration.','Los ingresos requieren una conversión comprobada. La medición de clics depende del servidor.']],
  'Estatísticas':[
   ['Mede o uso do portal público.','Measures public site usage.','Mide el uso del portal público.'],
   ['Escolha 7, 30 ou 90 dias e consulte páginas, dispositivos e compartilhamentos.','Choose 7, 30 or 90 days to view pages, devices and shares.','Elige 7, 30 o 90 días para consultar páginas, dispositivos y usos compartidos.'],
   ['Sessões e tempo são estimativas. Prévia e robôs conhecidos são excluídos.','Sessions and time are estimates. Previews and known bots are excluded.','Las sesiones y el tiempo son estimaciones. Se excluyen vistas previas y robots conocidos.']],
  'Páginas institucionais':[
   ['Guarda o conteúdo público sobre o portal e suas práticas editoriais.','Stores public information about the portal and its editorial practices.','Guarda información pública sobre el portal y sus prácticas editoriales.'],
   ['Edite título, resumo e seções em português, inglês e espanhol.','Edit the title, summary and sections in Portuguese, English and Spanish.','Edita el título, el resumen y las secciones en portugués, inglés y español.'],
   ['Somente registros com as três versões completas podem ser publicados.','Only records with all three complete language versions can be published.','Solo se pueden publicar registros con las tres versiones completas.']],
  'Operação':[
   ['Acompanha a automação e a fila editorial.','Monitors automation and the editorial queue.','Supervisa la automatización y la cola editorial.'],
   ['Confira tarefas e reservas de orçamento. Pause ou retome o processamento quando necessário.','Review tasks and budget reservations. Pause or resume processing as needed.','Revisa tareas y reservas de presupuesto. Pausa o reanuda el procesamiento si hace falta.'],
   ['Pausar afeta o processamento automático. Matérias já publicadas continuam no portal.','Pausing affects automatic processing. Published articles remain online.','Pausar afecta al procesamiento automático. Los artículos publicados siguen en línea.']],
  'Política editorial do DOT':[
   ['Mantém o prompt e as regras do DOT.','Stores DOT instructions and rules.','Guarda las instrucciones y reglas de DOT.'],
   ['Edite a política, consulte versões e solicite a busca do arquivo.','Edit policy, inspect versions and request archive scans.','Edita la política, consulta versiones y solicita búsquedas del archivo.'],
   ['Salvar cria uma versão ativa. A publicação exige imagem verificada e aprovação humana.','Saving creates an active version. Publication requires verified media and human approval.','Guardar crea una versión activa. Publicar requiere imagen verificada y aprobación humana.']],
  'Matérias':[
   ['Crie e acompanhe notícias, reviews, análises e guias.','Create and track news, reviews, analyses and guides.','Crea y sigue noticias, reseñas, análisis y guías.'],
   ['Abra uma matéria ou crie um rascunho. Envie à revisão e acompanhe as decisões.','Open an article or create a draft. Submit it for review and track decisions.','Abre un artículo o crea un borrador. Envíalo a revisión y sigue las decisiones.'],
   ['O fluxo comum exige revisão e aprovação. O administrador pode publicar diretamente a versão salva após as verificações editoriais. Alterações em matéria publicada viram propostas de correção.','The standard workflow requires review and approval. An administrator can publish the saved version directly after editorial checks. Published article edits become correction proposals.','El flujo habitual exige revisión y aprobación. El administrador puede publicar directamente la versión guardada tras las comprobaciones editoriales. Los cambios en artículos publicados generan propuestas de corrección.']],
  'Correções':[
   ['Reúne propostas de alteração de matérias publicadas.','Lists proposed changes to published articles.','Reúne propuestas de cambios en artículos publicados.'],
   ['Leia a justificativa e compare o conteúdo proposto antes de decidir.','Read the reason and compare the proposed content before deciding.','Lee la justificación y compara el contenido propuesto antes de decidir.'],
   ['Aceitar publica a correção; rejeitar mantém a versão atual. A decisão fica na auditoria.','Accepting publishes the correction; rejecting keeps the current version. The decision is audited.','Aceptar publica la corrección; rechazar conserva la versión actual. La decisión queda auditada.']],
  'Radar':[
   ['Mostra pautas descobertas nas fontes monitoradas.','Shows leads discovered from monitored sources.','Muestra temas descubiertos en las fuentes monitorizadas.'],
   ['Confira a origem e selecione Preparar matéria para colocar uma pauta na fila.','Check the source and choose Prepare article to queue a lead.','Revisa el origen y elige Preparar artículo para poner el tema en cola.'],
   ['A descoberta não publica uma matéria. A revisão editorial continua obrigatória.','A discovery does not publish an article. Editorial review is still required.','Un hallazgo no publica un artículo. La revisión editorial sigue siendo obligatoria.']],
  'Tarefas':[
   ['Mostra consultas e trabalhos da fila editorial.','Shows editorial queue jobs and source scans.','Muestra consultas y trabajos de la cola editorial.'],
   ['Solicite uma consulta às fontes ou tente novamente uma tarefa com falha.','Request a source scan or retry a failed task.','Solicita una consulta a las fuentes o reintenta una tarea fallida.'],
   ['Repetir recoloca a tarefa na fila. O processamento depende do serviço automático.','Retrying returns the task to the queue. Processing depends on the worker service.','Reintentar devuelve la tarea a la cola. El proceso depende del servicio automático.']],
  'Fontes':[
   ['Cadastre as origens usadas na apuração.','Manage sources used for research.','Registra los orígenes usados en la investigación.'],
   ['Informe a página, o tipo de fonte e o feed opcional. Confira a origem antes de habilitar consultas.','Enter the page, source type and optional feed. Verify the origin before enabling scans.','Indica la página, el tipo y el feed opcional. Verifica el origen antes de habilitar consultas.'],
   ['Um cadastro publicado só é consultado automaticamente se as consultas estiverem habilitadas.','Published sources are scanned automatically only when enabled.','Una fuente publicada solo se consulta automáticamente si está habilitada.']],
  'Mídia':[
   ['Biblioteca de imagens e seus créditos.','Library of images and credits.','Biblioteca de imágenes y créditos.'],
   ['Envie um arquivo ou edite um cadastro. Informe origem, licença, prova e texto alternativo.','Upload a file or edit a record. Provide origin, license, evidence and alt text.','Sube un archivo o edita un registro. Indica origen, licencia, prueba y texto alternativo.'],
   ['Só imagens publicadas e com autorização verificada ficam disponíveis para uso editorial.','Only published images with verified permission are available for editorial use.','Solo las imágenes publicadas con permiso verificado están disponibles para uso editorial.']],
  'Autorizações de mídia':[
   ['Registre permissões de uso e suas restrições.','Record usage permissions and restrictions.','Registra permisos de uso y restricciones.'],
   ['Informe titular, escopo, comprovante, condições e validade. Verifique a autorização.','Enter the rights holder, scope, evidence, terms and expiry. Verify the permission.','Indica titular, alcance, prueba, condiciones y vencimiento. Verifica el permiso.'],
   ['A autorização cobre apenas os arquivos dentro do escopo registrado.','Permission covers only files within the recorded scope.','El permiso cubre solo archivos dentro del alcance registrado.']],
  'Assessorias':[
   ['Gerencie contatos de imprensa e solicitações de mídia.','Manage press contacts and media requests.','Gestiona contactos de prensa y solicitudes de medios.'],
   ['Cadastre um contato verificado e prepare uma solicitação vinculada à matéria.','Register a verified contact and prepare a request linked to an article.','Registra un contacto verificado y prepara una solicitud vinculada al artículo.'],
   ['Aprovar uma solicitação autoriza seu envio pelo serviço configurado. Respostas exigem conferência.','Approving a request authorizes sending through the configured service. Replies require review.','Aprobar una solicitud autoriza su envío por el servicio configurado. Las respuestas requieren revisión.']],
  'Eventos':[
   ['Mantenha a agenda de eventos do portal.','Maintain the site event agenda.','Mantén la agenda de eventos del portal.'],
   ['Informe nome, início com fuso, descrição e página oficial.','Enter a name, start time with time zone, description and official page.','Indica nombre, inicio con zona horaria, descripción y página oficial.'],
   ['Salvar como publicado disponibiliza o evento ao público. Rascunhos ficam no CMS.','Saving as published makes the event public. Drafts stay in the CMS.','Guardar como publicado hace público el evento. Los borradores quedan en el CMS.']],
  'Lançamentos':[
   ['Organize datas exibidas no calendário de lançamentos.','Manage dates shown in the release calendar.','Organiza fechas del calendario de lanzamientos.'],
   ['Selecione a data, vincule o jogo e informe plataformas e confirmação.','Set the date, link the game and enter platforms and confirmation status.','Selecciona la fecha, vincula el juego e indica plataformas y confirmación.'],
   ['Um lançamento publicado alimenta o calendário. Confira rumores e datas antes de publicar.','Published releases feed the calendar. Check rumors and dates before publishing.','Los lanzamientos publicados alimentan el calendario. Revisa rumores y fechas antes de publicar.']],
  'Tags':[
   ['Gerencie as cores compartilhadas das plataformas e os marcadores editoriais.','Manage shared platform colors and editorial tags.','Gestiona colores compartidos y etiquetas editoriales.'],
   ['Cadastre plataformas em Consoles e selecione tags ao editar uma matéria.','Register platforms in Consoles and select tags when editing an article.','Registra plataformas en Consolas y selecciona etiquetas al editar un artículo.'],
   ['Alterar as cores de uma plataforma atualiza seus usos no portal.','Changing platform colors updates their uses across the portal.','Cambiar los colores de una plataforma actualiza sus usos en el portal.']],
  'Consoles':[
   ['Edite o catálogo e as fichas técnicas dos consoles.','Edit the console catalog and technical profiles.','Edita el catálogo y las fichas técnicas de consolas.'],
   ['Abra uma ficha para revisar história, especificações, imagens e datas por região.','Open a profile to review history, specifications, images and regional dates.','Abre una ficha para revisar historia, especificaciones, imágenes y fechas regionales.'],
   ['A navegação define os grupos e a ordem do catálogo público. Alterações publicadas aparecem no portal.','Navigation controls public catalog groups and order. Published changes appear on the site.','La navegación define grupos y orden del catálogo público. Los cambios publicados aparecen en el portal.']],
  'Jogos':[
   ['Cadastre jogos para relacionar matérias, imagens e lançamentos.','Register games to link articles, images and releases.','Registra juegos para vincular artículos, imágenes y lanzamientos.'],
   ['Abra um jogo para editar nome, descrição, plataformas, capa e versões em outros idiomas.','Open a game to edit its name, description, platforms, cover and language versions.','Abre un juego para editar nombre, descripción, plataformas, portada e idiomas.'],
   ['Publicado significa disponível para uso público. Versão 1 é a primeira gravação; cada edição aumenta o número.','Published means available for public use. Version 1 is the first save; each edit increases the number.','Publicado significa disponible para uso público. La versión 1 es el primer guardado; cada edición aumenta el número.']],
  'Equipe':[
   ['Gerencie os perfis dos críticos editoriais.','Manage editorial critic profiles.','Gestiona perfiles de críticos editoriales.'],
   ['Edite nome, especialidade, retrato, descrição e versões traduzidas. Retratos personalizados são cadastrados em Outras mídias como “Retrato editorial”.','Edit names, specialties, portraits, descriptions and translations. Add custom portraits in Other media as “Editorial portrait”.','Edita nombre, especialidad, retrato, descripción y traducciones. Registra retratos personalizados en Otras imágenes como “Retrato editorial”.'],
   ['Perfis publicados podem ser vinculados às matérias. A equipe tem página própria no portal.','Published profiles can be linked to articles. The team has its own site page.','Los perfiles publicados se pueden vincular a artículos. El equipo tiene su propia página.']],
  'Empresas':[
   ['Diretório de fabricantes, estúdios e distribuidoras.','Directory of manufacturers, studios and distributors.','Directorio de fabricantes, estudios y distribuidoras.'],
   ['Cadastre uma empresa ou importe sugestões como rascunhos. Confira a página oficial.','Add a company or import suggestions as drafts. Verify the official page.','Registra una empresa o importa sugerencias como borradores. Verifica su página oficial.'],
   ['Importar sugestões não habilita consultas automáticas.','Importing suggestions does not enable automatic scans.','Importar sugerencias no habilita consultas automáticas.']],
  'Curadoria':[
   ['Defina a ordem dos destaques editoriais da capa.','Set the order of editorial highlights on the homepage.','Define el orden de destacados editoriales de portada.'],
   ['Informe os identificadores das matérias publicados na ordem desejada, separados por vírgula.','Enter published article identifiers in the desired order, separated by commas.','Indica identificadores de artículos publicados en el orden deseado, separados por comas.'],
   ['Salvar como publicado altera a seleção usada na home.','Saving as published changes the selection used on the homepage.','Guardar como publicado cambia la selección de portada.']],
  'Traduções':[
   ['Gerencie versões em inglês e espanhol de matérias.','Manage English and Spanish versions of articles.','Gestiona versiones en inglés y español de artículos.'],
   ['Selecione a matéria publicada e informe título, resumo e texto traduzidos. Também é possível traduzir no editor da matéria.','Select a published article and enter its translated title, summary and text. You can also translate in the article editor.','Selecciona un artículo publicado e indica título, resumen y texto traducidos. También puedes traducir en el editor del artículo.'],
   ['A versão precisa estar publicada ou pronta na revisão da matéria para aparecer no portal.','The version must be published or ready in the article review to appear on the site.','La versión debe estar publicada o lista en la revisión del artículo para aparecer en el portal.']],
  'Menus e Navegação':[
   ['Organize os links públicos do cabeçalho e do rodapé.','Organize public header and footer links.','Organiza enlaces públicos del encabezado y el pie de página.'],
   ['Arraste os itens ou use as setas, edite os nomes e marque Visível para exibir cada opção.','Drag items or use arrows, edit labels and select Visible for each item.','Arrastra elementos o usa las flechas, edita nombres y marca Visible para cada opción.'],
   ['Confira a prévia nos três idiomas antes de publicar. Ocultar não exclui a página.','Check the preview in all three languages before publishing. Hiding does not delete the page.','Confirma la vista previa en los tres idiomas antes de publicar. Ocultar no elimina la página.']],
  'Design system':[
   ['Ajuste a aparência dos componentes compartilhados.','Adjust shared component styles.','Ajusta los estilos de componentes compartidos.'],
   ['Escolha um componente e confira os modos claro e escuro.','Choose a component and check light and dark modes.','Elige un componente y revisa los modos claro y oscuro.'],
   ['Publique para aplicar os parâmetros ao tema Next Level.','Publish to apply settings to the Next Level theme.','Publica para aplicar los parámetros al tema Next Level.']],
  'Aparência':[
   ['Compare identidades visuais do portal.','Compare the site visual identities.','Compara identidades visuales del portal.'],
   ['Abra uma prévia para navegar pela proposta. Use Ativar tema para escolhê-la.','Open a preview to explore a proposal. Use Activate theme to select it.','Abre una vista previa para explorar la propuesta. Usa Activar tema para elegirla.'],
   ['A prévia é individual. Ativar um tema altera o portal para todos.','Preview is individual. Activating a theme changes the site for everyone.','La vista previa es individual. Activar un tema cambia el portal para todos.']],
  'Configurações':[
   ['Controle parâmetros do fluxo editorial automático.','Control automatic editorial workflow settings.','Controla parámetros del flujo editorial automático.'],
   ['Ajuste prioridades, fontes permitidas ou bloqueadas e limite diário de pautas.','Set priorities, allowed or blocked sources and the daily lead limit.','Ajusta prioridades, fuentes permitidas o bloqueadas y el límite diario de temas.'],
   ['As opções afetam novas tarefas do processamento automático.','These options affect new automatic processing tasks.','Estas opciones afectan a nuevas tareas automáticas.']],
  'Usuários':[
   ['Gerencie contas e papéis de acesso à redação.','Manage newsroom accounts and access roles.','Gestiona cuentas y roles de acceso a la redacción.'],
   ['Crie uma conta ou altere o papel e o estado de uma conta existente.','Create an account or change an existing account role and status.','Crea una cuenta o cambia el rol y estado de una cuenta existente.'],
   ['O papel determina as ações disponíveis. Desativar impede o acesso da conta.','Roles determine available actions. Disabling prevents account access.','El rol determina las acciones disponibles. Desactivar impide el acceso de la cuenta.']],
  'Conta':[
   ['Altere a senha da sua própria conta.','Change your own account password.','Cambia la contraseña de tu cuenta.'],
   ['Informe a senha atual e repita a nova senha.','Enter your current password and repeat the new one.','Indica la contraseña actual y repite la nueva.'],
   ['Após salvar, entre novamente com a nova senha.','After saving, sign in again with the new password.','Después de guardar, inicia sesión con la nueva contraseña.']],
  'Auditoria':[
   ['Consulte o histórico de operações registradas.','Review the history of recorded operations.','Consulta el historial de operaciones registradas.'],
   ['Confira o responsável, a ação, o alvo e os detalhes de cada evento.','Check the actor, action, target and details of each event.','Revisa responsable, acción, destino y detalles de cada evento.'],
   ['Esta área é de consulta. Os eventos ajudam a rastrear alterações.','This area is read-only. Events help trace changes.','Esta área es de consulta. Los eventos ayudan a rastrear cambios.']]
 };
 const labels=[
  ['Como usar esta área','How to use this area','Cómo usar esta área'],['Para que serve','Purpose','Para qué sirve'],
  ['O que posso fazer','Available actions','Qué puedo hacer'],['Efeito das ações','Effect of actions','Efecto de las acciones'],
  ['Publicado','Published','Publicado'],['Rascunho','Draft','Borrador'],['Em revisão','In review','En revisión'],
  ['Aprovado','Approved','Aprobado'],['Arquivado','Archived','Archivado'],['Versão','Version','Versión'],
  ['Versão indica a revisão registrada. Ações editoriais também podem gerar uma nova versão.','Version identifies the recorded revision. Editorial actions may also create a new version.','La versión identifica la revisión registrada. Las acciones editoriales también pueden crear una nueva versión.'],
  ['Pendente','Pending','Pendiente'],['Em execução','Running','En ejecución'],['Concluída','Completed','Completada'],
  ['Falhou','Failed','Falló'],['Nova','New','Nueva'],['Na fila','Queued','En cola'],['Ignorada','Ignored','Ignorada'],
  ['Aceita','Accepted','Aceptada'],['Rejeitada','Rejected','Rechazada'],['Detalhes técnicos','Technical details','Detalles técnicos'],
  ['Nenhum registro nesta área.','No records in this area.','No hay registros en esta área.'],
  ['Nome ou título exibido no portal.','Name or title shown on the site.','Nombre o título mostrado en el portal.'],
  ['Identificador usado nos links e vínculos. Use letras minúsculas, números e hífens.','Identifier used in links and relationships. Use lowercase letters, numbers and hyphens.','Identificador usado en enlaces y vínculos. Usa minúsculas, números y guiones.'],
  ['Rascunho fica no CMS. Publicado disponibiliza o cadastro no portal. Arquivado retira a versão pública.','Draft stays in the CMS. Published makes the record public. Archived removes the public version.','El borrador queda en el CMS. Publicado hace público el registro. Archivado retira la versión pública.'],
  ['Escolha versões traduzidas manualmente. Campos vazios permanecem sem tradução.','Enter translations manually. Empty fields remain untranslated.','Introduce traducciones manualmente. Los campos vacíos quedan sin traducir.'],
  ['Processamento automático pausado','Automatic processing paused','Procesamiento automático pausado'],
  ['Processamento automático ativo','Automatic processing active','Procesamiento automático activo'],
  ['Estado da fila','Queue status','Estado de la cola'],['Reservas de orçamento em US$','Budget reservations in US$','Reservas de presupuesto en US$'],
  ['Justificativa da correção','Correction reason','Motivo de la corrección'],['Conteúdo proposto','Proposed content','Contenido propuesto'],
  ['Responsável','Actor','Responsable'],['Ação','Action','Acción'],['Destino','Target','Destino'],['Data','Date','Fecha'],
  ['Estados e versões','Statuses and versions','Estados y versiones'],
  ['Publicado aparece no portal. Rascunho fica no CMS. Arquivado deixa de aparecer no portal.','Published appears on the site. Draft stays in the CMS. Archived no longer appears on the site.','Publicado aparece en el portal. El borrador queda en el CMS. Archivado deja de aparecer.'],
  ['Em revisão aguarda decisão editorial. Aprovado está pronto para publicação ou agendamento.','In review awaits editorial action. Approved is ready for publication or scheduling.','En revisión espera una decisión editorial. Aprobado está listo para publicar o programar.'],
  ['Buscar nesta lista','Search this list','Buscar en esta lista'],['Todos os estados','All statuses','Todos los estados'],
  ['Nenhum resultado para os filtros.','No results for these filters.','No hay resultados para estos filtros.'],
  ['Estado desconhecido','Unknown status','Estado desconocido'],
  ['Descrição pública do cadastro.','Public description of the record.','Descripción pública del registro.'],
  ['Resumo exibido nas listas e no início da matéria.','Summary shown in lists and at the start of the article.','Resumen mostrado en listas y al inicio del artículo.'],
  ['Escreva o texto com um parágrafo por linha.','Write the text with one paragraph per line.','Escribe el texto con un párrafo por línea.'],
  ['Separe os nomes das plataformas por vírgulas.','Separate platform names with commas.','Separa los nombres de plataformas con comas.'],
  ['Escolha uma capa já autorizada na biblioteca de mídia.','Choose an authorized cover from the media library.','Elige una portada autorizada en la biblioteca de medios.'],
  ['A revisão do cadastro aumenta quando ele é salvo.','The record revision increases when it is saved.','La revisión del registro aumenta al guardarlo.'],
  ['Acesso negado para esta ação. Confira seu papel com o administrador.','Access denied for this action. Check your role with the administrator.','Acceso denegado. Consulta tu rol con el administrador.'],
  ['O registro mudou. Reabra a tela antes de salvar novamente.','The record changed. Reopen it before saving again.','El registro cambió. Ábrelo de nuevo antes de guardar.'],
  ['Confira os campos obrigatórios e tente novamente.','Check required fields and try again.','Revisa los campos obligatorios e inténtalo de nuevo.'],
  ['A ação exige outro responsável ou uma exceção justificada do administrador.','This action requires another reviewer or a justified administrator exception.','La acción requiere otro responsable o una excepción justificada del administrador.'],
  ['Entre novamente para continuar.','Sign in again to continue.','Inicia sesión de nuevo para continuar.'],
  ['Uploads estão desativados. Verifique a configuração de armazenamento.','Uploads are disabled. Check storage configuration.','Las subidas están desactivadas. Revisa el almacenamiento.'],
  ['Nenhuma tarefa nesta fila.','No tasks in this queue.','No hay tareas en esta cola.']
 ];
 const states={published:'Publicado',draft:'Rascunho',review:'Em revisão',approved:'Aprovado',archived:'Arquivado',
  pending:'Pendente',running:'Em execução',done:'Concluída',failed:'Falhou',new:'Nova',queued:'Na fila',ignored:'Ignorada',accepted:'Aceita',rejected:'Rejeitada'};
 for(const name of ['Mídia de jogos','Mídia de consoles','Outras mídias'])entries[name]=entries['Mídia'];
 const translations=[...Object.values(entries).flat(),...labels];
 window.GSAdminGuide={entries,translations,states};
})();
