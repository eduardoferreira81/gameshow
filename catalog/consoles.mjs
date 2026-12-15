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
  ['dreamcast','Dreamcast','Sega','dreamcast.webp','Dreamcast-Console-Set.png','CC BY-SA 3.0'],
];
const salesNintendo='https://www.nintendo.co.jp/ir/en/sale/hard_soft/index.html';
const historiesNintendo='https://press.nintendo.com/CompanyHistory';
const profiles = {
  'mega-drive': {
    history:[
      'A Sega lançou o Mega Drive no Japão em 29 de outubro de 1988. Na América do Norte, o console recebeu o nome Genesis. A empresa posicionou o aparelho de 16 bits como uma forma de levar experiências próximas aos arcades para casa.',
      'Sonic the Hedgehog chegou em 1991. O personagem passou a ser uma das principais referências comerciais da plataforma e o sucesso dos jogos ajudou o Genesis a disputar o mercado norte-americano.',
    ],
    specs:[['Modelo de referência','HAA-2500 (Japão)'],['CPU principal','Motorola 68000 a 7,67 MHz'],
      ['CPU auxiliar','Zilog Z80A a 3,58 MHz'],['Memória de trabalho','64 KB para o 68000 e 8 KB para o Z80A'],
      ['Mídia','Cartucho'],['Expansões','Mega-CD e Super 32X, acessórios separados']],
    games:['Sonic the Hedgehog','Sonic the Hedgehog 2','Streets of Rage 2','Golden Axe'],
    sales:'A Sega registra pelo menos 3 milhões de vendas no Japão e cita pelo menos 15 milhões de unidades na América do Norte e 8 milhões na Europa. São limites inferiores regionais, sem data de corte informada nas retrospectivas; não são um total mundial nem incluem automaticamente aparelhos de fabricação licenciada.',
    sources:[
      ['Sega: história e hardware','https://www.sega.jp/history/hard/megadrive/index.html'],
      ['Sega: retrospectiva e vendas no Japão','https://www.sega.jp/history/hard/column/column_03.html/'],
      ['Sega: cronologia e recortes das Américas e Europa','https://www.sega.jp/history/companyTimeline/'],
      ['Sega: catálogo de jogos','https://www.sega.jp/history/hard/megadrive/software.html'],
    ],
  },
  'super-nintendo': {
    history:[
      'O console estreou como Super Famicom no Japão em 1990 e chegou à América do Norte em 1991 com o nome Super Nintendo Entertainment System. O controle manteve o direcional e passou a oferecer dois botões de ombro.',
      'A rotação e o redimensionamento de planos gráficos do Mode 7 deram a jogos como F-Zero e Super Mario Kart uma maneira de sugerir profundidade sem recorrer a uma pista totalmente poligonal.',
    ],
    specs:[['CPU','65816 de 16 bits'],['Memória principal','1 Mbit (128 KiB)'],
      ['Memória de vídeo','0,5 Mbit (64 KiB)'],['Áudio','Sony SPC700, com oito canais de som'],
      ['Vídeo','Mode 7; RF, RGB e S-Video na ficha britânica'],['Mídia','Cartucho'],['Controles','Duas portas']],
    games:['Super Mario World','The Legend of Zelda: A Link to the Past','F-Zero','Super Mario Kart','Donkey Kong Country','Super Metroid'],
    sales:'49,10 milhões de consoles e 379,06 milhões de unidades de software no consolidado mundial Super Famicom/SNES da Nintendo até 31 de dezembro de 2016.',
    sources:[
      ['Nintendo: cronologia oficial',historiesNintendo],
      ['Nintendo: histórico, controle e catálogo',nintendo+'Super-Nintendo/Super-Nintendo-627040.html'],
      ['Nintendo: especificações',nintendo+'Super-Nintendo/Technical-Details/Technical-Details-627042.html'],
      ['Nintendo: vendas consolidadas',salesNintendo],
    ],
  },
  playstation: {
    history:[
      'A Sony lançou o primeiro PlayStation em 3 de dezembro de 1994 no Japão e ampliou a operação para a América do Norte e a Europa em 1995.',
      'O CD-ROM e o foco em gráficos tridimensionais ajudaram a definir o catálogo. Os controles mudaram ao longo da geração: o DualShock da fotografia não representa o controle original do lançamento.',
    ],
    specs:[['CPU','R3000 de 32 bits'],['Mídia','CD-ROM'],
      ['Dados de jogo','Cartões de memória externos'],['Controles','O controle original tinha direcional digital; os analógicos e a vibração vieram em revisões posteriores']],
    games:['Ridge Racer','Final Fantasy VII','Gran Turismo','Metal Gear Solid'],
    sales:'Mais de 102,4 milhões de consoles no total mundial informado pela Sony Interactive Entertainment. A Sony apresenta esse dado arredondado como um limite inferior.',
    sources:[
      ['PlayStation: história, hardware e jogos','https://www.playstation.com/pt-br/playstation-history/1994-ps-one/'],
      ['PlayStation: CPU e hardware (em inglês)','https://www.playstation.com/en-us/playstation-history/1994-ps-one/'],
      ['Sony Interactive Entertainment: vendas de hardware','https://sonyinteractive.com/en/our-company/business-data-sales/'],
    ],
  },
  nes: {
    history:[
      'O Family Computer, ou Famicom, estreou no Japão em 1983. O Nintendo Entertainment System chegou à América do Norte em 1985, com gabinete e apresentação diferentes, mas pertencente à mesma família de consoles.',
      'O direcional do controle e os jogos em cartucho marcaram a plataforma. Super Mario Bros., The Legend of Zelda e Metroid consolidaram séries que continuariam nas gerações seguintes.',
    ],
    specs:[['CPU','8 bits; 1,66 MHz na ficha britânica, não aplicável a todas as regiões'],
      ['Memória','2 KiB de RAM e 2 KiB de memória de vídeo'],['Vídeo','Até 256 × 240 pixels na ficha da Nintendo'],
      ['Mídia','Cartucho'],['Dimensões','255 × 85 × 202 mm na ficha britânica']],
    games:['Super Mario Bros.','The Legend of Zelda','Metroid','Super Mario Bros. 3'],
    sales:'61,91 milhões de consoles e 500,01 milhões de unidades de software no consolidado mundial da família Famicom/NES da Nintendo até 31 de dezembro de 2016.',
    sources:[
      ['Nintendo: cronologia oficial',historiesNintendo],
      ['Nintendo: histórico e jogos',nintendo+'Nintendo-Entertainment-System/Nintendo-Entertainment-System-627024.html'],
      ['Nintendo: especificações do modelo britânico',nintendo+'Nintendo-Entertainment-System/Technical-Details/Technical-Details-627027.html'],
      ['Nintendo: vendas consolidadas',salesNintendo],
    ],
  },
  dreamcast: {
    history:[
      'Lançado no Japão em 27 de novembro de 1998, o Dreamcast introduziu mídia GD-ROM e um modem para recursos de rede, com características do modem variando conforme a região.',
      'A Sega aproximou a experiência doméstica de seus arcades e experimentou serviços conectados. O fim da produção de hardware não encerrou imediatamente a publicação de jogos, como mostra o catálogo histórico da empresa.',
    ],
    specs:[['CPU','Hitachi SH-4 a 200 MHz'],['Gráficos','PowerVR2'],
      ['Mídia','GD-ROM, aproximadamente 1 GB'],['Áudio','Processador de áudio dedicado; até 64 canais PCM/ADPCM segundo a Sega'],
      ['Acessórios','Visual Memory Unit (VMU) e modem; especificações variam por região']],
    games:['Sonic Adventure','Shenmue','Crazy Taxi','Jet Set Radio'],
    sales:'A Sega informou 5,55 milhões de consoles e 29,05 milhões de unidades de software no acumulado mundial até março de 2000. O relatório seguinte informa 8,20 milhões e 51,63 milhões até março de 2001. A soma do primeiro acumulado com as vendas do exercício de 2001 não reproduz o segundo. Mantemos os totais conforme publicados; não são números vitalícios.',
    sources:[
      ['Sega: histórico, mídia e hardware','https://www.sega.jp/history/hard/dreamcast/'],
      ['Sega: catálogo de jogos','https://www.sega.jp/history/hard/dreamcast/software.html'],
      ['Sega: relatório anual de 2000, acumulado (p. 14 do PDF)','https://www.segasammy.co.jp/cms/wp-content/uploads/pdf/en/ir/e_sega_annual_tuuki_2000.pdf#page=14'],
      ['Sega: relatório anual de 2001, revisão financeira (p. 16 do PDF)','https://www.segasammy.co.jp/cms/wp-content/uploads/pdf/en/ir/e_sega_annual_tuuki_2001.pdf#page=16'],
    ],
  },
  'sega-saturn': {
    history:[
      'A Sega lançou o Saturn no Japão em 22 de novembro de 1994. Era seu sexto console doméstico de televisão, origem do nome: Saturno é o sexto planeta do Sistema Solar.',
      'O aparelho ampliou as possibilidades de jogos 2D e introduziu produções com polígonos em 3D. A placa de arcade ST-V, aparentada com o Saturn, ajudou a encurtar o caminho de alguns títulos dos fliperamas para casa. No Japão, JVC e Hitachi também lançaram versões próprias do aparelho.',
      'O Saturn entrou na disputa da transição de 16 para 32 bits. No Japão, o PlayStation chegou na mesma temporada de 1994; a Sega usou sua experiência nos arcades para diferenciar o novo console. Virtua Fighter, que acompanhou a estreia japonesa, dá uma ideia dessa estratégia.',
      'O catálogo mostra duas vocações lado a lado: ports de arcade como Sega Rally Championship e jogos feitos em torno da identidade do aparelho, como NiGHTS. A chegada do Dreamcast em novembro de 1998 marcou a troca de geração no Japão, sem que isso significasse o fim imediato de todos os lançamentos do Saturn.',

    ],
    specs:[
      ['Modelo de referência','Sega HST-3210 (Japão)'],['CPU','Dois Hitachi SH-2 de 32 bits, a 28,6 MHz cada'],
      ['Processador de áudio','Motorola 68EC000 a 11,3 MHz'],['Memória de trabalho','2 MB'],
      ['Memória de vídeo','1,5 MB'],['Memória de som','512 kB'],['Mídia','CD, unidade de dupla velocidade'],
      ['Dimensões','260 × 230 × 83 mm (largura × profundidade × altura)'],
    ],
    games:['Virtua Fighter','NiGHTS into Dreams…','Panzer Dragoon','Sega Rally Championship'],
    gameEntries:[
      {name:'Virtua Fighter',year:1994,genre:'Luta',publisher:'Sega',region:'Japão',reason:'Conversão de arcade lançada no mesmo dia que o console no Japão.'},
      {name:'Panzer Dragoon',year:1995,genre:'Tiro sobre trilhos',publisher:'Sega',region:'Japão',reason:'Usa o percurso dirigido e cenários poligonais para explorar a apresentação 3D.'},
      {name:'Sega Rally Championship',year:1995,genre:'Corrida',publisher:'Sega',region:'Japão',reason:'Outro exemplo da travessia do arcade para o catálogo doméstico.'},
      {name:'NiGHTS into Dreams…',year:1996,genre:'Ação',publisher:'Sega',region:'Japão',reason:'Jogo de voo em circuitos, distinto das conversões de arcade que ajudaram a lançar o console.'},
    ],
    accessories:[
      ['Controle padrão','O modelo japonês de referência trazia um controle digital. A Sega ofereceu controles adicionais conforme o jogo e o mercado.'],
      ['Cartucho de backup','A expansão de armazenamento usava a porta de cartucho, distinta do leitor de CDs.'],
      ['Expansão de RAM','Cartuchos de expansão atendiam jogos compatíveis; a presença da porta não significa suporte universal.'],
    ],
    revisions:[
      ['HST-3210','Modelo japonês usado como referência para as especificações desta ficha.'],
      ['V Saturn','Variante japonesa comercializada pela JVC/Victor.'],
      ['Hi Saturn','Variante japonesa da Hitachi, com funções multimídia próprias.'],
      ['Modelo da fotografia','A foto desta página é do primeiro modelo norte-americano; não representa a carcaça HST-3210.'],
    ],
    sales:'A JIPDEC registra cerca de 5,6 milhões de remessas até março de 1998. O recorte japonês é inferido pelo contexto do relatório. Em sua retrospectiva, a Sega menciona pelo menos 6 milhões de unidades remetidas no Japão, sem indicar a data de corte, e 500 mil vendidas no ano de lançamento (1994). São medidas de escopos distintos, não um total mundial de vendas ao consumidor.',
    sources:[
      ['Sega: histórico e especificações do Saturn',sega+'index.html'],
      ['Sega: retrospectiva do Saturn, com remessas no Japão','https://www.sega.jp/history/hard/column/column_05.html'],
      ['Sega: acessórios e expansões',sega+'devices.html'],
      ['Sega: catálogo japonês de jogos que publicou para o Saturn',sega+'software.html'],
      ['Sega: visão histórica do Dreamcast','https://www.sega.jp/history/hard/dreamcast/'],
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

// Generation is editorial taxonomy, not a manufacturer certification.
const eras=Object.freeze({
  'sega-saturn':[1994,'5'],'nintendo-64':[1996,'5'],'mega-drive':[1988,'4'],
  'super-nintendo':[1990,'4'],playstation:[1994,'5'],nes:[1983,'3'],dreamcast:[1998,'6'],
});
const photographHeights=Object.freeze({
  'sega-saturn':498,'nintendo-64':484,'mega-drive':388,'super-nintendo':467,
  playstation:413,nes:489,dreamcast:436,
});
export const consoles = data.map(([id,name,maker,image,file,license])=>({
  id,name,maker,image,year:eras[id][0],generation:eras[id][1],makerId:maker.toLowerCase(),kind:'home',photoHeight:photographHeights[id],source:commons+file,license:license??'Domínio público declarado pelo autor',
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
