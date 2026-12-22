export const gameConcepts=Object.freeze([
 {id:'aaa',name:'Gameshow AAA',description:'Capa cinematográfica em tela cheia, com seleção de destaques e faixas de descoberta.',reference:'Capas de jogos AAA · Flow Games'},
 {id:'network',name:'Gameshow Network',description:'Masthead editorial e redação digital com alta densidade de notícias.',reference:'GameSpot · PC Gamer'},
 {id:'interactive',name:'Gameshow Interactive',description:'Central de exploração com trilhos, navegação lateral e seleção interativa.',reference:'Interfaces de jogos · Nintendo Blast'},
 {id:'arena',name:'Gameshow Arena',description:'Identidade de transmissão com destaques em disputa e cobertura em painéis.',reference:'Transmissões de esports · Flow Games'},
 {id:'universe',name:'Gameshow Universe',description:'Mapa de editorias e plataformas com capas em uma composição orbital.',reference:'Catálogos de jogos · Voxel'},
 {id:'mosaic',name:'Gameshow Mosaic',description:'Painel de capas assimétricas com mosaico editorial e navegação compacta.'},
 {id:'chronicle',name:'Gameshow Chronicle',description:'Linha do tempo de notícias com destaque editorial e leitura em fluxo.'},
 {id:'studio',name:'Gameshow Studio',description:'Capa de revista digital em composição dividida, tipografia autoral e vitrines.'},
 {id:'command',name:'Gameshow Command',description:'Central técnica modular com painel de editorias, boletins e calendário.'},
 {id:'versus',name:'Gameshow Versus',description:'Duas manchetes em destaque lado a lado, com capítulos editoriais em blocos de contraste.'}
]);
export const conceptIds=gameConcepts.map(c=>c.id);
export const previousConceptIds=['spotlight','playdeck','checkpoint','console-hub','arcade-grid'];
