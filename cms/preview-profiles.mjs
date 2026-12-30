// Editorial roster from the approved preview. Existing CMS IDs remain stable so
// published articles, drafts and historical revisions keep their author links.
const rows=[
 ['lia-vetor','Lia Vetor','racing','Corridas','Corridas, física e desenho de pistas.','maya-apex','Maya Apex','Corridas',
  'Maya começou a explorar jogos de corrida pelo desenho das pistas e pelas diferenças entre acerto e velocidade. Hoje, observa como física, aderência e escolhas de trajetória moldam cada volta.',
  ['Racing','Maya explores racing games through track design, car setup and speed. Her coverage examines how physics, grip and racing lines shape each lap.'],
  ['Carreras','Maya explora los juegos de carreras a través del diseño de circuitos, los ajustes y la velocidad. Observa cómo la física, el agarre y la trayectoria moldean cada vuelta.']],
 ['ryuji-sato','Ryuji Sato','fighting','Luta','Sistemas de combate e jogos de luta.','caio-punho','Caio Punho','Luta',
  'Caio cresceu acompanhando partidas de fliperama e se interessa pelo espaço entre reflexos, leitura do adversário e domínio de movimentos. Sua cobertura acompanha sistemas de combate e cenas competitivas.',
  ['Fighting','Caio follows arcade fighting games, combat systems and competitive scenes, with an interest in reactions, reading opponents and mastering moves.'],
  ['Lucha','Caio sigue los juegos de lucha de arcade, sus sistemas de combate y la escena competitiva. Le interesan los reflejos, la lectura del rival y el dominio de movimientos.']],
 ['kika-alvor','Luna Rune','luna-rune','RPG e JRPG','Luna tem fascínio por mundos extensos, fichas de personagens e histórias que mudam com as escolhas. Seu olhar editorial aproxima narrativa, sistemas de progressão e desenho de encontros.','aki-hoshino','Aki Hoshino','RPG e JRPG',
  'Aki Hoshino é metódica, curiosa e dona de um humor discreto. Ela lê RPGs como sistemas de escolhas: observa se combate, progressão e narrativa se sustentam e se as decisões realmente transformam a jornada. Valoriza profundidade e ritmo, sem medir um jogo apenas pelas horas de conteúdo.',
  ['RPG and JRPG','Aki Hoshino is methodical, curious and quietly witty. She reads RPGs as systems of choice, tracing how combat, progression and story support one another and whether decisions truly shape the journey. She values depth and pacing over sheer hours of content.'],
  ['RPG y JRPG','Aki Hoshino es metódica, curiosa y de humor discreto. Lee los RPG como sistemas de decisiones: observa cómo se sostienen el combate, la progresión y la narrativa, y si las elecciones transforman de verdad el viaje. Valora la profundidad y el ritmo por encima de las horas de contenido.']],
 ['pixel','Pixel','retro','Retrogames','História dos consoles e jogos clássicos.','nico-pixel','Nico Pixel','Retrogames',
  'Nico coleciona memórias de locadoras e cartuchos e gosta de investigar como máquinas antigas resolviam limites técnicos. Escreve sobre a história dos consoles, suas bibliotecas e a preservação dos jogos.',
  ['Retro games','Nico writes about console history, game libraries and preservation, exploring how older machines worked within technical limits.'],
  ['Juegos retro','Nico escribe sobre la historia de las consolas, sus bibliotecas y la preservación de juegos, investigando cómo las máquinas antiguas resolvían sus límites técnicos.']],
 ['nina-vale','Nina Vale','adventure','Aventura e plataforma','Exploração, movimento e desenho de fases.','iris-quest','Iris Quest','Aventura e plataforma',
  'Iris se interessa pela sensação de movimento e pela curiosidade que leva a explorar cada canto de um cenário. Sua cobertura acompanha aventuras, plataformas e as ideias que tornam uma fase memorável.',
  ['Adventure and platformers','Iris covers adventures and platformers, focusing on movement, exploration and the ideas that make a level memorable.'],
  ['Aventura y plataformas','Iris cubre aventuras y plataformas, con interés en el movimiento, la exploración y las ideas que hacen memorable una fase.']],
 ['dante-moraes','Dante Moraes','strategy','Estratégia e simulação','Sistemas de gestão, mapas e planejamento.','theo-tatico','Theo Tático','Estratégia e simulação',
  'Theo se interessou por jogos em que uma pequena decisão transforma uma cidade ou uma fábrica. Suas pautas investigam cadeias de produção, economia e planejamento em sistemas complexos.',
  ['Strategy and simulation','Theo investigates strategy and simulation games through production chains, economies and planning, and how small decisions transform cities or factories.'],
  ['Estrategia y simulación','Theo investiga juegos de estrategia y simulación a través de cadenas de producción, economía y planificación, y cómo pequeñas decisiones transforman ciudades o fábricas.']],
 ['davi-placar',null,null,null,null,'davi-placar','Davi Placar','Esportes',
  'Davi acompanha jogos esportivos com atenção ao ritmo das partidas, às licenças, aos modos de carreira e às escolhas que fazem cada temporada parecer viva.',
  ['Sports','Davi covers sports games, leagues and career modes, focusing on match flow, licenses and the details that make each season feel alive.'],
  ['Deportes','Davi cubre juegos deportivos, ligas y modos de carrera, con atención al ritmo, las licencias y los detalles que hacen viva cada temporada.']],
 ['mila-prisma','Mila Prisma','mila-prisma','Casual, puzzle e ritmo','Mila gosta de jogos que transformam poucos comandos em ideias marcantes. Ela escreve sobre quebra-cabeças, experiências casuais e jogos de ritmo, observando clareza, acessibilidade e expressão.','mila-prisma','Mila Prisma','Casual, puzzle e ritmo',
  'Mila é espontânea, inventiva e atenta aos pequenos detalhes. Antes de chamar um jogo de fácil ou difícil, pergunta se suas regras foram bem explicadas. Ela observa como comandos, ritmo, feedback e acessibilidade transformam uma ideia simples em algo marcante e que dá vontade de revisitar.',
  ['Casual, puzzle and rhythm','Mila is spontaneous, inventive and alert to small details. Before calling a game easy or hard, she asks whether its rules are explained well. She explores how controls, rhythm, feedback and accessibility turn a simple idea into something memorable and worth revisiting.'],
  ['Casual, puzles y ritmo','Mila es espontánea, ingeniosa y atenta a los pequeños detalles. Antes de llamar fácil o difícil a un juego, pregunta si sus reglas se explican bien. Observa cómo los controles, el ritmo, la respuesta y la accesibilidad convierten una idea sencilla en algo memorable y que invita a volver.']]
];
export const previewProfiles=rows.map(([id,oldTitle,oldPortrait,oldSpecialty,oldDescription,slug,title,specialty,description,en,es])=>({
 id,slug,seedIfMissing:!oldTitle||id==='mila-prisma',old:oldTitle?{title:oldTitle,specialty:oldSpecialty,description:oldDescription,portrait:'/assets/next-level/media/critic-'+oldPortrait+'.webp'}:null,
 payload:{title,specialty,description,specialties:[specialty],...(id==='kika-alvor'?{designRevision:3}:id==='mila-prisma'?{designRevision:2}:{}),...(id==='pixel'?{active:false}:{}),portrait:'/assets/next-level/media/critic-'+slug+'.webp',
  localizations:{en:{title,specialty:en[0],description:en[1]},es:{title,specialty:es[0],description:es[1]}}}
}));
export const profileById=new Map(previewProfiles.map(p=>[p.id,p]));
export const profileBySlug=new Map(previewProfiles.map(p=>[p.slug,p]));
// Preserve the previous public RPG profile URL while its identity changes.
profileBySlug.set('luna-rune',profileById.get('kika-alvor'));
export const profilePath=id=>'/equipe/'+(profileById.get(id)?.slug??id)+'/';
export const profileId=slug=>profileBySlug.get(slug)?.id??slug;
export const profilePortraits=new Set(previewProfiles.map(p=>p.payload.portrait));
const genreProfiles=[
 [/sport|football|soccer|futebol|esporte|basketball|basquete|baseball|tennis|corrida de carro/i,'davi-placar'],
 [/casual|puzzle|puz[zl]|quebra.cabe|rhythm|ritmo|música|musical/i,'mila-prisma'],
 [/racing|corrida|race/i,'lia-vetor'],[/fight|luta|combate/i,'ryuji-sato'],[/rpg|jrpg/i,'kika-alvor'],
 [/adventure|aventura|platform|plataforma/i,'nina-vale'],[/strategy|estratégia|simulation|simulação/i,'dante-moraes']
];
export function profileForGenre(value){
 const terms=(Array.isArray(value)?value:[value]).filter(v=>typeof v==='string').join(' ');
 return genreProfiles.find(([pattern])=>pattern.test(terms))?.[1]??null;
}
export function sortProfiles(records){
 const rank=id=>{const i=previewProfiles.findIndex(p=>p.id===id);return i<0?999:i;};
 return [...records].sort((a,b)=>rank(a.slug)-rank(b.slug)||a.slug.localeCompare(b.slug));
}
// Only replace unchanged legacy seeds. Editorial modifications remain intact.
export async function syncPreviewProfiles(pool,siteId='gameshow'){
 const c=await pool.getConnection();let updated=0;
 try{
  await c.beginTransaction();
  for(const p of previewProfiles){
   const [rows]=await c.execute("SELECT payload,revision FROM gs_newsroom_record WHERE site_id=? AND kind='profile' AND slug=? FOR UPDATE",[siteId,p.id]);
   if(!rows.length){
    if(!p.seedIfMissing)continue;
    await c.execute("INSERT INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES(?,'profile',?,?,'published')",[siteId,p.id,JSON.stringify(p.payload)]);
    await c.execute("INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)",[siteId,'system:preview-roster','profile-seed','profile:'+p.id,JSON.stringify({title:p.payload.title,specialty:p.payload.specialty})]);
    updated++;continue;
   }
   const current=typeof rows[0].payload==='string'?JSON.parse(rows[0].payload):rows[0].payload;
   if(p.payload.designRevision&&current.designRevision!==p.payload.designRevision){
    const next={...current,...p.payload};
    await c.execute("UPDATE gs_newsroom_record SET payload=?,revision=revision+1 WHERE site_id=? AND kind='profile' AND slug=?",[JSON.stringify(next),siteId,p.id]);
    await c.execute("INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)",
     [siteId,'system:preview-roster','profile-design-refresh','profile:'+p.id,JSON.stringify({designRevision:next.designRevision,previousTitle:current.title,title:next.title,revision:rows[0].revision+1})]);
    updated++;continue;
   }
   if(p.payload.active===false&&current.active===undefined){
    const next={...current,active:false};
    await c.execute("UPDATE gs_newsroom_record SET payload=?,revision=revision+1 WHERE site_id=? AND kind='profile' AND slug=?",[JSON.stringify(next),siteId,p.id]);
    await c.execute("INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)",[siteId,'system:preview-roster','profile-retire-from-active-roster','profile:'+p.id,JSON.stringify({revision:rows[0].revision+1})]);
    updated++;continue;
   }
   if(!p.old)continue;
   const old=current;
   if(!Object.entries(p.old).every(([k,v])=>old[k]===v))continue;
   const next={...old,...p.payload};
   await c.execute("UPDATE gs_newsroom_record SET payload=?,revision=revision+1 WHERE site_id=? AND kind='profile' AND slug=?",[JSON.stringify(next),siteId,p.id]);
   await c.execute("INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)",
    [siteId,'system:preview-roster','profile-reference-sync','profile:'+p.id,JSON.stringify({previous:old,revision:rows[0].revision+1})]);
   updated++;
  }
  await c.commit();return updated;
 }catch(e){await c.rollback();throw e;}finally{c.release();}
}
