const commons = 'https://commons.wikimedia.org/wiki/File:';
const sega = 'https://www.sega.jp/history/hard/segasaturn/';
const nintendo = 'https://www.nintendo.com/en-gb/Hardware/Nintendo-History/';
const data = [
  ['sega-saturn','Sega Saturn','Sega','saturn.webp','Sega-Saturn-Console-Set-Mk1.png'],
  ['nintendo-64','Nintendo 64','Nintendo','n64.webp','N64-Console-Set.png'],
  ['mega-drive','Mega Drive / Genesis','Sega','mega-drive.webp','Sega-Genesis-Mod1-Set.png'],
  ['super-nintendo','Super Nintendo','Nintendo','super-nintendo.webp','SNES-Mod1-Console-Set.png','CC BY-SA 3.0'],
  ['playstation','PlayStation','Sony','playstation.webp','PSX-Console-wController.png'],
  ['nes','NES','Nintendo','nes.webp','NES-Console-Set.png'],
  ['dreamcast','Dreamcast','Sega','dreamcast.webp','Dreamcast-Console-Set.jpg','CC BY-SA 3.0'],
];
const profiles = {
  'sega-saturn': {
    history:[
      'A Sega lançou o Saturn no Japão em 22 de novembro de 1994. Era seu sexto console doméstico de televisão, origem do nome: Saturno é o sexto planeta do Sistema Solar.',
      'O aparelho ampliou as possibilidades de jogos 2D e introduziu produções com polígonos em 3D. A placa de arcade ST-V, aparentada com o Saturn, ajudou a encurtar o caminho de alguns títulos dos fliperamas para casa. No Japão, JVC e Hitachi também lançaram versões próprias do aparelho.',
    ],
    specs:[
      ['Modelo de referência','Sega HST-3210 (Japão)'],['CPU','Dois Hitachi SH-2 de 32 bits, a 28,6 MHz cada'],
      ['Processador de áudio','Motorola 68EC000 a 11,3 MHz'],['Memória de trabalho','2 MB'],
      ['Memória de vídeo','1,5 MB'],['Memória de som','512 kB'],['Mídia','CD, unidade de dupla velocidade'],
      ['Dimensões','260 × 230 × 83 mm (largura × profundidade × altura)'],
    ],
    games:['Virtua Fighter','NiGHTS into Dreams…','Panzer Dragoon','Sega Rally Championship'],
    sales:'O relatório setorial japonês da JIPDEC registra aproximadamente 5,6 milhões de aparelhos remetidos até o fim de março de 1998, no contexto do mercado japonês. Não é um total mundial vitalício nem uma medida de vendas ao consumidor final.',
    sources:[
      ['Sega: histórico e especificações do Saturn',sega+'index.html'],
      ['Sega: catálogo japonês de jogos que publicou para o Saturn',sega+'software.html'],
      ['JIPDEC: levantamento contemporâneo de remessas (p. 13 do PDF)','https://www.jipdec.or.jp/archives/publications/J0001255.pdf#page=13'],
    ],
  },
  'nintendo-64': {
    history:[
      'O Nintendo 64 estreou em 1996. O lançamento norte-americano, em 29 de setembro, trouxe Super Mario 64, o primeiro jogo da série Super Mario com jogabilidade inteiramente em 3D.',
      'A Nintendo manteve o cartucho como mídia principal. Dois anos depois, The Legend of Zelda: Ocarina of Time levou a série Zelda ao 3D no mesmo console.',
    ],
    specs:[
      ['CPU','MIPS RISC de 64 bits, derivado da série R4000, a 93,75 MHz'],
      ['Coprocessador','Reality Co-Processor a 62,5 MHz'],['Memória','RDRAM; a ficha da Nintendo especifica 36 Mbit para o componente'],
      ['Resoluções listadas','256 × 224 a 640 × 480'],['Mídia','Cartucho'],
      ['Dimensões','260 × 190 × 73 mm (largura × profundidade × altura)'],['Peso','1,1 kg'],
    ],
    games:['Super Mario 64','The Legend of Zelda: Ocarina of Time','Mario Kart 64','Star Fox 64'],
    sales:'32,93 milhões de consoles e 224,97 milhões de unidades de software, no consolidado mundial da Nintendo até 31 de dezembro de 2016.',
    sources:[
      ['Nintendo: cronologia oficial','https://press.nintendo.com/CompanyHistory'],
      ['Nintendo: especificações técnicas',nintendo+'Nintendo-64/Technical-Details/Technical-Details-627050.html'],
      ['Nintendo: catálogo de clássicos do Nintendo 64','https://www.nintendo.com/au/games/nintendo-switch/nintendo-64-nintendo-classics/'],
      ['Nintendo: vendas acumuladas de hardware e software','https://www.nintendo.co.jp/ir/en/sale/hard_soft/index.html'],
    ],
  },
};

const photographHeights=Object.freeze({
  'sega-saturn':498,'nintendo-64':484,'mega-drive':388,'super-nintendo':467,
  playstation:413,nes:489,dreamcast:436,
});
export const consoles = data.map(([id,name,maker,image,file,license])=>({
  id,name,maker,image,photoHeight:photographHeights[id],source:commons+file,license:license??'Domínio público declarado pelo autor',
  profile:profiles[id]??null,
}));
export const consoleById = new Map(consoles.map(item=>[item.id,item]));
// Explicitly curated, many-to-many; never infer a platform from a title,
// a generic “Console” tag or an unrelated author's personal preferences.
export const relatedByConsole = Object.freeze({
  'sega-saturn':['saturn-dois-processadores'],
  'nintendo-64':['nintendo-64-vendas'],
  'mega-drive':[],
  'super-nintendo':[],
  'playstation':[],
  'nes':[],
  'dreamcast':[],
});

export const consoleEditorial = Object.freeze([
  {
    id:'saturn-dois-processadores', platformId:'sega-saturn', kind:'Hardware',
    title:'Por que o Sega Saturn tinha dois processadores principais?',
    summary:'A ficha da Sega separa os dois SH-2 de 32 bits do processador de áudio e do hardware de vídeo.',
    paragraphs:[
      'Dois Hitachi SH-2, cada um a 28,6 MHz, executam o processamento principal. Isso não equivale a um processador de 57,2 MHz: a frequência representa o ritmo de cada componente, não uma velocidade somável.',
      'A ficha oficial lista subsistemas diferentes para som e imagem. Para comparar o Saturn com outro console, faz mais sentido identificar o que a arquitetura delega a cada bloco do que comparar apenas a quantidade de processadores.',
      'O parentesco com a placa de arcade ST-V também ajuda a entender por que as conversões de fliperama fazem parte da história do Saturn. A Sega descreve esse caminho em seu arquivo de hardware.',
    ],
  },
  {
    id:'nintendo-64-vendas', platformId:'nintendo-64', kind:'Análises',
    title:'Nintendo 64: o que significam os 32,93 milhões de consoles?',
    summary:'A Nintendo divulga o acumulado mundial de hardware e software como duas métricas separadas.',
    paragraphs:[
      'No quadro consolidado de 31 de dezembro de 2016, a Nintendo registra 32,93 milhões de consoles e 224,97 milhões de unidades de software para o Nintendo 64. São totais acumulados mundiais, não o volume de vendas daquele ano.',
      'Dividir o segundo número pelo primeiro dá cerca de 6,83 unidades de software por console. É uma razão do catálogo inteiro: não mede quantos jogos cada dono comprou nem quantos aparelhos ainda estão em uso.',
      'Uma comparação com outras plataformas deve usar a mesma definição de unidade, período e território. Uma remessa parcial de outro fabricante não pode ser tratada como um total mundial de vendas equivalente.',
    ],
  },
]);
