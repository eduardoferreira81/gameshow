import {updatedConsolePhoto} from './console-photo-updates.mjs';
import { consoles } from '../catalog/consoles.mjs';
import timeline from '../catalog/console-timeline.cjs';
import { expandedConsoles } from './console-expansion.mjs';
import approvedAdditions from './approved-console-additions.json' with { type: 'json' };
import previewAdditions from './preview-console-additions.json' with { type: 'json' };

// Editorial notes describe recognizable features of each title.
const gameNotes={
 'mega-drive':{
  'Sonic the Hedgehog':'Apresenta a corrida de Sonic por fases com caminhos alternativos.',
  'Sonic the Hedgehog 2':'Introduz Tails na série principal e permite jogar com os dois personagens.',
  'Streets of Rage 2':'Expande o combate de rua da série com novos movimentos.',
  'Golden Axe':'Leva ao console a aventura de ação e fantasia dos arcades.'
 },
 'super-nintendo':{
  'Super Mario World':'Apresenta Yoshi como companheiro de Mario nas fases.',
  'The Legend of Zelda: A Link to the Past':'Alterna a exploração entre duas versões do mundo.',
  'F-Zero':'Corrida futurista em pistas que exploram a rotação de planos gráficos.',
  'Super Mario Kart':'Combina corridas locais com itens e personagens da série Mario.',
  'Donkey Kong Country':'Usa gráficos pré-renderizados na aventura de plataforma.',
  'Super Metroid':'Organiza a exploração de Zebes em torno de novas habilidades.'
 },
 playstation:{
  'Ridge Racer':'Conversão de arcade centrada em corridas e derrapagens.',
  'Final Fantasy VII':'Leva a série a cenários pré-renderizados e personagens poligonais.',
  'Gran Turismo':'Reúne carros e pistas em uma estrutura de progressão por licenças e corridas.',
  'Metal Gear Solid':'Combina infiltração, narrativa e cenários tridimensionais.'
 },
 nes:{
  'Super Mario Bros.':'Define uma sequência de fases de plataforma com percursos e obstáculos variados.',
  'The Legend of Zelda':'Propõe explorar Hyrule e encontrar itens em masmorras.',
  'Metroid':'Mistura exploração e ação em um mapa interligado.',
  'Super Mario Bros. 3':'Acrescenta um mapa de mundos e novas transformações.'
 },
 dreamcast:{
  'Sonic Adventure':'Apresenta campanhas com personagens e estilos de jogo distintos.',
  'Shenmue':'Combina exploração urbana, diálogos e sequências de ação.',
  'Crazy Taxi':'Adapta a corrida contra o tempo dos arcades para o console.',
  'Jet Set Radio':'Usa uma estética de contornos marcados em uma aventura sobre patins.'
 },
 'nintendo-64':{
  'Super Mario 64':'Explora movimentação tridimensional com o controle analógico.',
  'The Legend of Zelda: Ocarina of Time':'Introduz a exploração 3D de Hyrule na série principal.',
  'Mario Kart 64':'Leva as corridas de kart da Nintendo a pistas tridimensionais.',
  'Star Fox 64':'Combina combates em voo com rotas alternativas.'
 }
};
// The initial catalog remains editable after import. Existing CMS records are never replaced.
export function consoleSeed() {
  return consoles.filter(c=>c.profile).map(c=>({slug:c.id,payload:{
    title:c.name,description:c.profile.history[0],maker:c.maker,makerId:c.makerId,
    year:c.year,generation:c.generation,kind:c.kind,history:c.profile.history,
    specs:c.profile.specs,games:c.profile.gameEntries??c.profile.games.map(name=>({name,reason:gameNotes[c.id]?.[name]??''})),
    sales:c.profile.sales,sources:c.profile.sources,accessories:c.profile.accessories??[],
    revisions:c.profile.revisions??[],image:{path:'/assets/next-level/media/'+c.image,
      width:900,height:c.photoHeight,source:c.source,credit:'Evan-Amos / Vanamo Online Game Museum',
      license:c.license}
  }})).concat(expandedConsoles(),approvedAdditions,previewAdditions).map(entry=>({...entry,payload:{...entry.payload,
    image:updatedConsolePhoto(entry.slug,entry.payload.image),
    ...(timeline.knownReleases[entry.slug]?{releaseDates:timeline.knownReleases[entry.slug]}:{}),
    ...(timeline.knownVariants[entry.slug]?{variants:timeline.knownVariants[entry.slug]}:{}),
    ...(timeline.marks[entry.slug]?{logoKey:entry.slug}:{})}}));
}
let catalogImagePaths;
export function isCatalogImage(path) {
  catalogImagePaths??=new Set([
    ...consoleSeed().map(c=>c.payload.image.path),
    ...Object.values(timeline.marks).map(m=>'/assets/next-level/media/marks/'+m.file),
    ...['console-preview-playstation-5','console-preview-atari-2600','playstation-4-front','xbox-one-front','xbox-front',
      'playstation-4','xbox-one','xbox',...['nintendo-switch-2','nintendo-switch','playstation-5','playstation-4','xbox-series-x','xbox-one'].map(id=>'logo-'+id)]
      .map(id=>'/assets/next-level/media/'+id+'.webp')
  ]);
  return catalogImagePaths.has(path);
}
