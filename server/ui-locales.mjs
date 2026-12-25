import {decodeHTML} from 'entities';
// Interface strings shared by every public edition. Editorial text is localized separately.
const rows=[
 ['Próximos lançamentos','Upcoming releases','Próximos lanzamientos'],['Lançamentos recentes','Recent releases','Lanzamientos recientes'],
 ['Leia também','Read also','Lee también'],['Publicidade','Advertising','Publicidad'],['Espaço publicitário','Advertising space','Espacio publicitario'],['Conteúdo complementar','Supplementary content','Contenido complementario'],
 ['Localização','Location','Ubicación'],['Identificação da plataforma','Platform identification','Identificación de la plataforma'],
 ['Fonte da marca','Logo source','Fuente del logotipo'],['marca dos EUA','US logo','logotipo de EE. UU.'],
 ['ilustração geométrica Gameshow','Gameshow geometric illustration','ilustración geométrica de Gameshow'],
 ['símbolo colorido','colored symbol','símbolo de color'],
 ['Domínio público declarado pelo autor','Public domain as declared by the author','Dominio público según el autor'],
 ['Domínio público (fotografia)','Public domain (photograph)','Dominio público (fotografía)'],
 ['Recorte e conversão para WebP','Cropped and converted to WebP','Recortado y convertido a WebP'],
 ['Licença','License','Licencia'],['Crédito','Credit','Crédito'],
 ['Ficha técnica e história','Specifications and history','Ficha técnica e historia'],
 ['Outros','Other','Otros'],
 ['Navegação móvel','Mobile navigation','Navegación móvil'],
 ['Espaço publicitário reservado','Reserved advertising space','Espacio publicitario reservado'],
 ['728 × 90 · Anuncie no portal','728 × 90 · Advertise on the portal','728 × 90 · Anuncia en el portal'],
 ['Corrida em pista de SuperTuxKart','A race on a SuperTuxKart track','Una carrera en una pista de SuperTuxKart'],
 ['Pista de SuperTuxKart 0.9','SuperTuxKart 0.9 track','Pista de SuperTuxKart 0.9'],
 ['Cena de 0 A.D.','0 A.D. scene','Escena de 0 A.D.'],
 ['Ponto de controle em SuperTux','Checkpoint in SuperTux','Punto de control en SuperTux'],
 ['Mapa de Freeciv em 3D','3D map in Freeciv','Mapa en 3D de Freeciv'],
 ['Tela de abertura de OpenTTD','OpenTTD title screen','Pantalla de inicio de OpenTTD'],
 ['Pular para o conteúdo','Skip to content','Saltar al contenido'],
 ['Projeto editorial','Editorial project','Proyecto editorial'],['Início','Home','Inicio'],['Notícias','News','Noticias'],['Reviews','Reviews','Reseñas'],
 ['Análises','Analysis','Análisis'],['Guias','Guides','Guías'],['Lançamentos','Releases','Lanzamientos'],
 ['Retro Lab','Retro Lab','Retro Lab'],['Especiais','Features','Especiales'],['Hardware','Hardware','Hardware'],
 ['Plataformas','Platforms','Plataformas'],['Redação','Newsroom','Redacción'],['Créditos','Credits','Créditos'],
 ['Explore','Explore','Explora'],['Acervo','Archive','Archivo'],['Idioma','Language','Idioma'],
 ['Navegação principal','Main navigation','Navegación principal'],['Navegação de plataformas','Platform navigation','Navegación de plataformas'],
 ['Sistema','System','Sistema'],['Claro','Light','Claro'],['Escuro','Dark','Oscuro'],['Tema','Theme','Tema'],
 ['Busca','Search','Búsqueda'],['Buscar','Search','Buscar'],['Pesquisar','Search','Buscar'],
 ['Jogos, cultura e memória dos videogames.','Games, culture and video game history.','Juegos, cultura y memoria de los videojuegos.'],
 ['© Gameshow · Portal editorial de games','© Gameshow · Video game editorial portal','© Gameshow · Portal editorial de videojuegos'],
 ['Voltar ao topo ↑','Back to top ↑','Volver arriba ↑'],['Jogos, cultura e memória','Games, culture and history','Juegos, cultura y memoria'],
 ['Em destaque','Featured','Destacado'],['Destaques editoriais','Editorial highlights','Selección editorial'],
 ['Últimas Notícias','Latest News','Últimas noticias'],['Análises em Destaque','Featured Analysis','Análisis destacados'],
 ['Reviews em Destaque','Featured Reviews','Reseñas destacadas'],['Calendário de Lançamentos','Release Calendar','Calendario de lanzamientos'],
 ['Plataformas em destaque','Featured Platforms','Plataformas destacadas'],['Mais Conteúdos','More Stories','Más contenidos'],
 ['Guias em destaque','Featured Guides','Guías destacadas'],['Ver todas','View all','Ver todo'],['Ver todos','View all','Ver todo'],
 ['Ver seção','View section','Ver sección'],['Ver completo','View calendar','Ver calendario'],['Ver biblioteca','View library','Ver biblioteca'],
 ['Explorar','Explore','Explorar'],['Acervo editorial','Editorial archive','Archivo editorial'],['Agenda editorial','Editorial calendar','Agenda editorial'],
 ['Visualização','View','Vista'],['Lista','List','Lista'],['Grade','Grid','Cuadrícula'],['☰ Lista','☰ List','☰ Lista'],['▦ Grade','▦ Grid','▦ Cuadrícula'],
 ['Tipo','Type','Tipo'],['Mesa','Home consoles','Sobremesa'],['Portáteis','Handhelds','Portátiles'],['Portáteis e híbridos','Handhelds and hybrids','Portátiles e híbridos'],
 ['Ordenação','Sort by','Ordenar por'],['Geração','Generation','Generación'],['Fabricante','Manufacturer','Fabricante'],
 ['Por geração','By generation','Por generación'],['Por fabricante','By manufacturer','Por fabricante'],
 ['Todos os consoles','All consoles','Todas las consolas'],['História','History','Historia'],['Ficha técnica','Specifications','Ficha técnica'],
 ['Modelos e revisões','Models and revisions','Modelos y revisiones'],['Modelos e cores','Models and colors','Modelos y colores'],
 ['Jogos marcantes','Notable games','Juegos destacados'],['Acessórios','Accessories','Accesorios'],['Fontes','Sources','Fuentes'],
 ['Fontes e créditos','Sources and credits','Fuentes y créditos'],['Fonte','Source','Fuente'],['Vendas e remessas','Sales and shipments','Ventas y envíos'],
 ['Lançamentos por mercado','Regional launches','Lanzamientos por mercado'],['Matérias relacionadas','Related stories','Artículos relacionados'],
 ['Ainda não há matérias cadastradas para este console.','No stories have been linked to this console yet.','Todavía no hay artículos vinculados a esta consola.'],
 ['Especificações em apuração.','Specifications are being researched.','Especificaciones en investigación.'],
 ['Dados em apuração.','Data is being researched.','Datos en investigación.'],['Datas em apuração.','Dates are being researched.','Fechas en investigación.'],
 ['Processamento','Processing','Procesamiento'],['Gráficos e áudio','Graphics and audio','Gráficos y audio'],['Gráficos','Graphics','Gráficos'],
 ['Mídia e recursos','Media and features','Medios y funciones'],['Mídia','Media','Medio'],['Memória','Memory','Memoria'],
 ['Tela','Screen','Pantalla'],['Controles','Controllers','Controles'],['Controle','Controller','Control'],['Alimentação','Power','Alimentación'],
 ['Dimensões','Dimensions','Dimensiones'],['Peso','Weight','Peso'],['Estreia','Debut','Estreno'],['Conexão','Connection','Conexión'],
 ['Vídeo','Video','Vídeo'],['Áudio','Audio','Audio'],['Cartucho','Cartridge','Cartucho'],['Cartuchos','Cartridges','Cartuchos'],
 ['Armazenamento interno','Internal storage','Almacenamiento interno'],['Expansão de armazenamento','Storage expansion','Ampliación de almacenamiento'],
 ['Saída de vídeo','Video output','Salida de vídeo'],['Modelo de referência','Reference model','Modelo de referencia'],
 ['Resoluções listadas','Listed resolutions','Resoluciones indicadas'],['Coprocessador','Coprocessor','Coprocesador'],
 ['Processador de áudio','Audio processor','Procesador de audio'],['Híbrido','Hybrid','Híbrida'],
 ['Japão','Japan','Japón'],['Estados Unidos','United States','Estados Unidos'],['Reino Unido','United Kingdom','Reino Unido'],['Brasil','Brazil','Brasil'],
 ['Preço de lançamento','Launch price','Precio de lanzamiento'],['Crédito da fotografia','Photo credit','Crédito de la fotografía'],
 ['Arquivo e condições de uso','File and usage terms','Archivo y condiciones de uso'],['Fechar ×','Close ×','Cerrar ×'],
 ['Equipe editorial','Editorial team','Equipo editorial'],['Equipe Editorial','Editorial Team','Equipo editorial'],
 ['Perfil editorial','Editorial profile','Perfil editorial'],['Especialidade','Specialty','Especialidad'],
 ['Matérias assinadas','Authored stories','Artículos firmados'],['Matérias da equipe','Team stories','Artículos del equipo'],
 ['Nenhuma matéria vinculada.','No linked stories.','No hay artículos vinculados.'],['Correção','Correction','Corrección'],
 ['Confirmado','Confirmed','Confirmado'],['Anúncio oficial','Official announcement','Anuncio oficial'],['Vazamento','Leak','Filtración'],
 ['Desmentido','Denied','Desmentido'],['Atualizado','Updated','Actualizado'],['Em apuração','Investigating','En investigación'],
 ['Notícia','News','Noticia'],['Guia','Guide','Guía'],['Lançamento','Release','Lanzamiento'],['Evento','Event','Evento'],
 ['Espaço publicitário','Advertising space','Espacio publicitario'],['Reservado para anúncio','Reserved for advertising','Reservado para publicidad'],
 ['Anuncie no portal','Advertise on the portal','Anuncia en el portal'],['Ler matéria','Read story','Leer artículo'],
 ['Ver todos os consoles','View all consoles','Ver todas las consolas'],['Anterior','Previous','Anterior'],['Próximo','Next','Siguiente'],
 ['Trilha de navegação','Breadcrumb','Ruta de navegación'],['Voltar','Back','Volver'],['Pesquisar no portal','Search the portal','Buscar en el portal'],
 ['Nenhum resultado encontrado.','No results found.','No se encontraron resultados.'],['Resultados da busca','Search results','Resultados de búsqueda'],
 ['Buscar matérias e plataformas','Search stories and platforms','Buscar artículos y plataformas'],
 ['Data de publicação','Publication date','Fecha de publicación'],['Publicado em','Published','Publicado el'],
 ['Atualizado em','Updated','Actualizado el'],['Publicado','Published','Publicado'],['Atualizado','Updated','Actualizado'],
 ['Seleção editorial','Editorial selection','Selección editorial'],['Explore o universo dos games.','Explore the world of games.','Explora el universo de los videojuegos.'],
 ['Biblioteca de videogames','Video game library','Biblioteca de videojuegos'],['Gameshow · Acervo','Gameshow · Archive','Gameshow · Archivo'],
 ['O acervo dos games','The games archive','El archivo de videojuegos'],
 ['Histórias, plataformas e jogos que merecem ser revisitados.','Stories, platforms and games worth revisiting.','Historias, plataformas y juegos que merece la pena recordar.'],
 ['Navegar no acervo','Browse the archive','Explorar el archivo'],['Explorar o portal','Explore the portal','Explorar el portal'],
 ['Aparência','Appearance','Apariencia'],['Menu','Menu','Menú'],['Acervo','Archive','Archivo'],
 ['Leitura','Reading','Lectura'],['Todos os consoles','All consoles','Todas las consolas'],
 ['Mesa e híbridos','Home and hybrid consoles','Sobremesa e híbridas'],['Doméstico','Home console','Consola doméstica'],
 ['Modelo','Model','Modelo'],['Créditos e fontes','Credits and sources','Créditos y fuentes'],
 ['Nenhuma matéria publicada.','No published stories.','No hay artículos publicados.'],
 ['Sem resultados','No results','Sin resultados'],['Matérias','Stories','Artículos'],['Jogos','Games','Juegos'],
 ['Calendário','Calendar','Calendario'],['Data','Date','Fecha'],['Link oficial','Official link','Enlace oficial'],
 ['Leitura em português disponível','Read the Portuguese original','Leer el original en portugués'],
 ['Tradução indisponível neste momento.','Translation currently unavailable.','Traducción no disponible por el momento.']
];
export const uiStrings=Object.fromEntries(['en','es'].map((lang,i)=>[lang,new Map(rows.map(r=>[r[0],r[i+1]]))]));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function localizeInterface(html,locale){
 const dict=uiStrings[locale];if(!dict)return html;
 const translate=s=>{
  s=decodeHTML(s);
  if(dict.has(s))return dict.get(s);
  const marketFallback=s.match(/^Estreia: (\d{4}) · mercados em apuração\.$/);
  if(marketFallback)return locale==='en'?`Debut: ${marketFallback[1]} · regional launches are being researched.`:`Estreno: ${marketFallback[1]} · lanzamientos por mercado en investigación.`;
  const brandedTitle=s.match(/^(.*) \| Projeto editorial$/);
  if(brandedTitle)return translate(brandedTitle[1])+' | '+dict.get('Projeto editorial');
  if(s.startsWith('· '))return '· '+translate(s.slice(2));
  const capture=s.match(/^Captura oficial de Factorio (\d+)$/);
  if(capture)return (locale==='en'?'Official Factorio screenshot ':'Captura oficial de Factorio ')+capture[1];
  if(s.startsWith('Ler matéria: '))return (locale==='en'?'Read story: ':'Leer artículo: ')+s.slice(13);
  if(s==='Gameshow · Início')return locale==='en'?'Gameshow · Home':'Gameshow · Inicio';
  const prefix=s.match(/^(Anterior|Próximo): (.+)$/);
  if(prefix)return dict.get(prefix[1])+': '+translate(prefix[2]);
  if(s.includes(' · '))return s.split(' · ').map(part=>{
   if(dict.has(part))return dict.get(part);
   const g=part.match(/^(\d+)ª geração$/);
   return g?(locale==='en'?'Generation '+g[1]:'Generación '+g[1]):part;
  }).join(' · ');
  const suffix=s.match(/^(.* · )(\d+)ª geração$/);
  if(suffix)return suffix[1]+(locale==='en'?'Generation '+suffix[2]:'Generación '+suffix[2]);
  const generation=s.match(/^(\d+)ª geração$/);
  if(generation)return locale==='en'?'Generation '+generation[1]:('Generación '+generation[1]);
  const count=s.match(/^(\d+) (aparelhos e expansões|matérias publicadas)$/);
  if(count)return count[1]+' '+(count[2]==='aparelhos e expansões'?(locale==='en'?'systems and expansions':'equipos y expansiones'):(locale==='en'?'published stories':'artículos publicados'));
  return s;
 };
 // Only complete text nodes and user-facing attributes. URLs, code and data attributes stay intact.
 html=html.replace(/>([^<>]+)</g,(_,s)=>{
  const m=s.match(/^(\s*)([\s\S]*?)(\s*)$/);const t=translate(m[2]);return '>'+(t===decodeHTML(m[2])?s:m[1]+escape(t)+m[3])+'<';
 });
 return html.replace(/\b(aria-label|title|placeholder|alt)="([^"]*)"/g,(_,key,value)=>key+'="'+(translate(value)===decodeHTML(value)?value:escape(translate(value)))+'"');
}
