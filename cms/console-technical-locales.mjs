import {hardwareText,hardwareName} from './console-hardware-locales.mjs';
import gameLocales from './console-game-locales.json' with {type:'json'};
import {consoleSeed} from './console-seed.mjs';
import {localizedConsoleHistory} from './console-localizations.mjs';
import {uiStrings} from '../server/ui-locales.mjs';

// Technical labels and descriptions are translated only from recognized source values.
const rows=`Modelo de referência|Reference model|Modelo de referencia
Memória de trabalho|Working memory|Memoria de trabajo
Memória de vídeo|Video memory|Memoria de vídeo
Memória de som|Sound memory|Memoria de sonido
CPU principal|Main CPU|CPU principal
CPU auxiliar|Auxiliary CPU|CPU auxiliar
Expansões|Expansions|Expansiones
Memória principal|Main memory|Memoria principal
Dados de jogo|Game data|Datos de juego
Acessórios|Accessories|Accesorios
Processador|Processor|Procesador
Memória RAM|RAM|Memoria RAM
Armazenamento|Storage|Almacenamiento
Tela do modelo original|Original model screen|Pantalla del modelo original
Modos|Modes|Modos
Armazenamento do modelo original|Original model storage|Almacenamiento del modelo original
Armazenamento original|Original storage|Almacenamiento original
Mídia do modelo original|Original model media|Medio del modelo original
Estreia mundial|Worldwide debut|Estreno mundial
Toque|Touch|Táctil
Rede|Network|Red
Saída|Output|Salida
Compatibilidade|Compatibility|Compatibilidad
Saídas|Outputs|Salidas
Expansão|Expansion|Expansión
Vídeo e áudio|Video and audio|Vídeo y audio
CD, unidade de dupla velocidade|CD, double-speed drive|CD, lector de doble velocidad
260 × 230 × 83 mm (largura × profundidade × altura)|260 × 230 × 83 mm (width × depth × height)|260 × 230 × 83 mm (ancho × fondo × alto)
Sega HST-3210 (Japão)|Sega HST-3210 (Japan)|Sega HST-3210 (Japón)
HAA-2500 (Japão)|HAA-2500 (Japan)|HAA-2500 (Japón)
Dois Hitachi SH-2 de 32 bits, a 28,6 MHz cada|Two 32-bit Hitachi SH-2s, 28.6 MHz each|Dos Hitachi SH-2 de 32 bits, a 28,6 MHz cada uno
Motorola 68EC000 a 11,3 MHz|Motorola 68EC000 at 11.3 MHz|Motorola 68EC000 a 11,3 MHz
MIPS RISC de 64 bits, derivado da série R4000, a 93,75 MHz|64-bit MIPS RISC derived from the R4000 series, at 93.75 MHz|MIPS RISC de 64 bits derivado de la serie R4000, a 93,75 MHz
Reality Co-Processor a 62,5 MHz|Reality Co-Processor at 62.5 MHz|Reality Co-Processor a 62,5 MHz
RDRAM; a ficha da Nintendo especifica 36 Mbit para o componente|RDRAM; Nintendo specifies 36 Mbit for the component|RDRAM; Nintendo especifica 36 Mbit para el componente
256 × 224 a 640 × 480|256 × 224 to 640 × 480|256 × 224 a 640 × 480
Cartucho|Cartridge|Cartucho
260 × 190 × 73 mm (largura × profundidade × altura)|260 × 190 × 73 mm (width × depth × height)|260 × 190 × 73 mm (ancho × fondo × alto)
Motorola 68000 a 7,67 MHz|Motorola 68000 at 7.67 MHz|Motorola 68000 a 7,67 MHz
Zilog Z80A a 3,58 MHz|Zilog Z80A at 3.58 MHz|Zilog Z80A a 3,58 MHz
64 KB para o 68000 e 8 KB para o Z80A|64 KB for the 68000 and 8 KB for the Z80A|64 KB para el 68000 y 8 KB para el Z80A
Mega-CD e Super 32X, acessórios separados|Mega-CD and Super 32X, sold separately|Mega-CD y Super 32X, accesorios separados
65816 de 16 bits|16-bit 65816|65816 de 16 bits
Sony SPC700, com oito canais de som|Sony SPC700, with eight sound channels|Sony SPC700, con ocho canales de sonido
Mode 7; RF, RGB e S-Video na ficha britânica|Mode 7; RF, RGB and S-Video in the UK specification|Mode 7; RF, RGB y S-Video en la ficha británica
Duas portas|Two ports|Dos puertos
R3000 de 32 bits|32-bit R3000|R3000 de 32 bits
Cartões de memória externos|External memory cards|Tarjetas de memoria externas
O controle original tinha direcional digital; os analógicos e a vibração vieram em revisões posteriores|The original controller had a digital pad; analog controls and vibration came in later revisions|El mando original tenía cruceta digital; los controles analógicos y la vibración llegaron en revisiones posteriores
8 bits; 1,66 MHz na ficha britânica, não aplicável a todas as regiões|8 bits; 1.66 MHz in the UK specification, not applicable to all regions|8 bits; 1,66 MHz en la ficha británica, no aplicable a todas las regiones
2 KiB de RAM e 2 KiB de memória de vídeo|2 KiB RAM and 2 KiB video memory|2 KiB de RAM y 2 KiB de memoria de vídeo
Até 256 × 240 pixels na ficha da Nintendo|Up to 256 × 240 pixels in Nintendo’s specification|Hasta 256 × 240 píxeles en la ficha de Nintendo
255 × 85 × 202 mm na ficha britânica|255 × 85 × 202 mm in the UK specification|255 × 85 × 202 mm en la ficha británica
Hitachi SH-4 a 200 MHz|Hitachi SH-4 at 200 MHz|Hitachi SH-4 a 200 MHz
GD-ROM, aproximadamente 1 GB|GD-ROM, approximately 1 GB|GD-ROM, aproximadamente 1 GB
Processador de áudio dedicado; até 64 canais PCM/ADPCM segundo a Sega|Dedicated audio processor; up to 64 PCM/ADPCM channels according to Sega|Procesador de audio dedicado; hasta 64 canales PCM/ADPCM según Sega
Visual Memory Unit (VMU) e modem; especificações variam por região|Visual Memory Unit (VMU) and modem; specifications vary by region|Visual Memory Unit (VMU) y módem; las especificaciones varían por región
CD-ROM e DVD-ROM|CD-ROM and DVD-ROM|CD-ROM y DVD-ROM
Nintendo GameCube Game Disc|Nintendo GameCube Game Disc|Nintendo GameCube Game Disc
Quatro portas|Four ports|Cuatro puertos
Intel Pentium III personalizado|Custom Intel Pentium III|Intel Pentium III personalizado
Disco rígido interno|Internal hard drive|Disco duro interno
Com ou sem fio, conforme o acessório|Wired or wireless, depending on accessory|Con o sin cable, según el accesorio
Blu-ray e DVD|Blu-ray and DVD|Blu-ray y DVD
SIXAXIS ou DualShock 3, conforme a edição|SIXAXIS or DualShock 3, depending on edition|SIXAXIS o DualShock 3, según la edición
Discos Wii e, em modelos compatíveis, GameCube|Wii discs and, on compatible models, GameCube discs|Discos Wii y, en modelos compatibles, GameCube
Memória interna e cartão SD|Internal memory and SD card|Memoria interna y tarjeta SD
AMD Jaguar de oito núcleos|Eight-core AMD Jaguar|AMD Jaguar de ocho núcleos
AMD de oito núcleos|Eight-core AMD|AMD de ocho núcleos
LCD de 6,2 polegadas|6.2-inch LCD|LCD de 6,2 pulgadas
Cartão de jogo e download|Game card and download|Tarjeta de juego y descarga
TV, mesa e portátil no modelo original|TV, tabletop and handheld on the original model|TV, sobremesa y portátil en el modelo original
AMD RDNA 2 personalizado|Custom AMD RDNA 2|AMD RDNA 2 personalizado
SSD de 825 GB|825 GB SSD|SSD de 825 GB
SSD de 1 TB|1 TB SSD|SSD de 1 TB
LCD de 7,9 polegadas|7.9-inch LCD|LCD de 7,9 pulgadas
Cartões microSD Express para expansão|microSD Express cards for expansion|Tarjetas microSD Express para ampliación
Até 4K a 60 fps em software compatível|Up to 4K at 60 fps in compatible software|Hasta 4K a 60 fps en software compatible
5 de junho de 2025|June 5, 2025|5 de junio de 2025
CPU Sharp LR35902|CPU Sharp LR35902|CPU Sharp LR35902
8 KB de RAM principal|8 KB main RAM|8 KB de RAM principal
Tela LCD monocromática 160 × 144|Monochrome LCD 160 × 144|LCD monocroma 160 × 144
Cartuchos Game Boy|Game Boy cartridges|Cartuchos Game Boy
Quatro pilhas AA no modelo original|Four AA batteries in the original model|Cuatro pilas AA en el modelo original
Porta Game Link|Game Link port|Puerto Game Link
4 MB de RAM principal|4 MB main RAM|4 MB de RAM principal
Duas telas de 256 × 192|Two 256 × 192 screens|Dos pantallas de 256 × 192
Tela inferior resistiva|Resistive lower screen|Pantalla inferior resistiva
Cartões DS e slot GBA no modelo original|DS cards and GBA slot on the original model|Tarjetas DS y ranura GBA en el modelo original
Wi-Fi e comunicação local|Wi-Fi and local communication|Wi-Fi y comunicación local
Processador ARM da plataforma 3DS|3DS platform ARM processor|Procesador ARM de la plataforma 3DS
128 MB de memória principal no original|128 MB main memory in the original|128 MB de memoria principal en el original
Tela superior 400 × 240 por olho em modo 3D|Upper screen 400 × 240 per eye in 3D mode|Pantalla superior 400 × 240 por ojo en modo 3D
Cartões 3DS e compatibilidade com muitos jogos DS|3DS cards and compatibility with many DS games|Tarjetas 3DS y compatibilidad con muchos juegos DS
Bateria recarregável|Rechargeable battery|Batería recargable
CPU MIPS Allegrex|CPU MIPS Allegrex|CPU MIPS Allegrex
Graphics Engine da Sony|Sony Graphics Engine|Graphics Engine de Sony
32 MB de RAM no modelo inicial|32 MB RAM in the initial model|32 MB de RAM en el modelo inicial
Tela LCD 480 × 272|LCD 480 × 272|LCD 480 × 272
UMD e Memory Stick Duo|UMD and Memory Stick Duo|UMD y Memory Stick Duo
Wi-Fi nos modelos compatíveis|Wi-Fi on compatible models|Wi-Fi en modelos compatibles
1986 no mercado internacional; 1987 no Japão|1986 internationally; 1987 in Japan|1986 en el mercado internacional; 1987 en Japón
VDP da Sega|Sega VDP|VDP de Sega
Cartuchos e Sega Card|Cartridges and Sega Card|Cartuchos y Sega Card
Controle de dois botões|Two-button controller|Control de dos botones
Saída varia por revisão|Output varies by revision|La salida varía por revisión
Motorola 68000 adicional|Additional Motorola 68000|Motorola 68000 adicional
Memória dedicada de programa e dados|Dedicated program and data memory|Memoria dedicada de programa y datos
Áudio PCM e leitura de CD|PCM audio and CD reading|Audio PCM y lectura de CD
Mídia CD-ROM|CD-ROM media|Medio CD-ROM
Requer Mega Drive ou Genesis compatível|Requires compatible Mega Drive or Genesis|Requiere Mega Drive o Genesis compatible
Alimentação e cabos dependem da revisão|Power and cables depend on revision|Alimentación y cables dependen de la revisión
Dois Hitachi SH-2|Two Hitachi SH-2s|Dos Hitachi SH-2
Controlador de vídeo próprio|Dedicated video controller|Controlador de vídeo propio
Áudio PWM|PWM audio|Audio PWM
Cartuchos de 32X|32X cartridges|Cartuchos de 32X
Entrada AV com cabo de ligação ao Mega Drive|AV input with cable to Mega Drive|Entrada AV con cable de conexión a Mega Drive
Requer fonte própria|Requires its own power supply|Requiere fuente propia
2 MB de RAM principal|2 MB main RAM|2 MB de RAM principal
Processadores gráficos de vídeo da plataforma|Platform graphics processors|Procesadores gráficos de la plataforma
Saída de vídeo composta e outras conforme modelo|Composite video and other outputs depending on model|Vídeo compuesto y otras salidas según modelo
Controle com porta para encadeamento|Controller with daisy-chain port|Control con puerto de conexión en cadena
Motorola 68000 e chips Tom e Jerry|Motorola 68000 and Tom and Jerry chips|Motorola 68000 y chips Tom y Jerry
GPU e DSP integrados aos chips personalizados|GPU and DSP integrated into custom chips|GPU y DSP integrados en chips personalizados
Controle com teclado numérico|Controller with numeric keypad|Control con teclado numérico
Jaguar CD vendido como expansão|Jaguar CD sold as expansion|Jaguar CD vendido como expansión
Tela LCD colorida 160 × 144|Color LCD 160 × 144|LCD en color 160 × 144
Cartuchos Game Gear|Game Gear cartridges|Cartuchos Game Gear
Seis pilhas AA|Six AA batteries|Seis pilas AA
Porta de conexão entre portáteis|Handheld link port|Puerto de conexión entre portátiles
CPU da família LR35902 com modo rápido|LR35902-family CPU with fast mode|CPU de la familia LR35902 con modo rápido
32 KB de RAM principal|32 KB main RAM|32 KB de RAM principal
Cartuchos Game Boy e Game Boy Color compatíveis|Compatible Game Boy and Game Boy Color cartridges|Cartuchos Game Boy y Game Boy Color compatibles
Duas pilhas AA|Two AA batteries|Dos pilas AA
Tela LCD 240 × 160|LCD 240 × 160|LCD 240 × 160
32 KB de RAM interna rápida e 256 KB externa|32 KB fast internal RAM and 256 KB external|32 KB de RAM interna rápida y 256 KB externa
Cartuchos Game Boy Advance|Game Boy Advance cartridges|Cartuchos Game Boy Advance
Duas pilhas AA no original|Two AA batteries in the original|Dos pilas AA en el original
Cabo de ligação próprio|Dedicated link cable|Cable de conexión propio
Chips Mikey e Suzy|Mikey and Suzy chips|Chips Mikey y Suzy
Tela colorida 160 × 102|Color screen 160 × 102|Pantalla en color 160 × 102
Cartuchos próprios|Dedicated cartridges|Cartuchos propios`;
const dictionary=new Map(rows.split('\n').map(r=>{const [pt,en,es]=r.split('|');return [pt,{en,es}]}));
const salesRows=[
 ['sega-saturn','JIPDEC records about 5.6 million shipments by March 1998. The report’s context suggests Japan. Sega’s retrospective mentions at least 6 million units shipped in Japan without a cutoff date, and 500,000 sold in the 1994 launch year. These measures have different scopes and are not a worldwide consumer-sales total.','JIPDEC registra unos 5,6 millones de envíos hasta marzo de 1998. El contexto sugiere Japón. Sega menciona al menos 6 millones enviados en Japón sin fecha límite y 500.000 vendidos en el año de lanzamiento, 1994. Son medidas de distinto alcance y no un total mundial de ventas al consumidor.'],
 ['nintendo-64','Nintendo’s worldwide total through December 31, 2016: 32.93 million consoles and 224.97 million software units.','Total mundial de Nintendo hasta el 31 de diciembre de 2016: 32,93 millones de consolas y 224,97 millones de unidades de software.'],
 ['mega-drive','Sega records at least 3 million sales in Japan and cites at least 15 million units in North America and 8 million in Europe. These regional lower bounds have no stated cutoff and are not a worldwide total or an automatic count of licensed hardware.','Sega registra al menos 3 millones de ventas en Japón y cita al menos 15 millones de unidades en Norteamérica y 8 millones en Europa. Estos mínimos regionales no indican fecha límite ni constituyen un total mundial o un recuento automático de equipos bajo licencia.'],
 ['super-nintendo','Nintendo’s worldwide Super Famicom/SNES total through December 31, 2016: 49.10 million consoles and 379.06 million software units.','Total mundial de Super Famicom/SNES de Nintendo hasta el 31 de diciembre de 2016: 49,10 millones de consolas y 379,06 millones de unidades de software.'],
 ['playstation','More than 102.4 million consoles worldwide, according to Sony Interactive Entertainment. Sony presents the rounded figure as a lower bound.','Más de 102,4 millones de consolas en todo el mundo, según Sony Interactive Entertainment. Sony presenta la cifra redondeada como un mínimo.'],
 ['nes','Nintendo’s worldwide Famicom/NES total through December 31, 2016: 61.91 million consoles and 500.01 million software units.','Total mundial de Famicom/NES de Nintendo hasta el 31 de diciembre de 2016: 61,91 millones de consolas y 500,01 millones de unidades de software.'],
 ['dreamcast','Sega reported 5.55 million consoles and 29.05 million software units worldwide through March 2000. The next report gives 8.20 million and 51.63 million through March 2001. Adding the 2001 fiscal-year sales to the first total does not reproduce the second. These are the published totals, not lifetime figures.','Sega informó de 5,55 millones de consolas y 29,05 millones de unidades de software hasta marzo de 2000. El informe siguiente indica 8,20 y 51,63 millones hasta marzo de 2001. Sumar las ventas del ejercicio 2001 al primer total no reproduce el segundo. Son cifras publicadas, no totales de toda la vida comercial.']
];
const unavailable=['Sem total mundial oficial confirmado neste cadastro. Remessas e vendas ao consumidor podem ter recortes diferentes.','Sem total mundial oficial confirmado neste cadastro.','Dados em apuração.'];
const unavailableTranslations=[
 ['No official worldwide total is confirmed in this record. Shipments and consumer sales may have different scopes.','No hay un total mundial oficial confirmado en esta ficha. Los envíos y las ventas al consumidor pueden tener alcances distintos.'],
 ['No official worldwide total is confirmed in this record.','No hay un total mundial oficial confirmado en esta ficha.'],
 ['Data is being researched.','Datos en investigación.']
];
const seeds=new Map(consoleSeed().map(r=>[r.slug,r.payload]));
const salesMap=new Map(salesRows.map(([id,en,es])=>[seeds.get(id)?.sales,{en,es}]));
unavailable.forEach((v,i)=>salesMap.set(v,{en:unavailableTranslations[i][0],es:unavailableTranslations[i][1]}));
for(const [pt,en,es] of [
 ['21,74 milhões de unidades no consolidado da Nintendo.','21.74 million units in Nintendo’s consolidated figures.','21,74 millones de unidades en las cifras consolidadas de Nintendo.'],
 ['101,63 milhões de unidades no consolidado da Nintendo.','101.63 million units in Nintendo’s consolidated figures.','101,63 millones de unidades en las cifras consolidadas de Nintendo.']
])salesMap.set(pt,{en,es});
const technicalIdentifiers=new Set(['512 kB','1 Mbit (128 KiB)','0,5 Mbit (64 KiB)','PowerVR2','128 bytes','IBM Gekko','ATI Flipper','NVIDIA NV2A','IBM Xenon','ATI Xenos','IBM Broadway','DualShock 4','AMD Zen 2','Blu-ray UHD','Joy-Con 2','ARM9 e ARM7','GPU PICA200','3DO Company','Atari','Game Link','64 KB de RAM']);
const technical=/^(?:[\d., ×–-]+(?:\s?(?:MB|GB|KB|KiB|MiB|Mbit|Mbit\/s|bytes|kg|MHz|pixels|Mbit|Mibit|Mbit|bits|mm))?|(?:CPU|GPU|DSP|MIPS|RISC|ARM|AMD|Intel|Motorola|IBM|ATI|NVIDIA|Sony|Sega|Nintendo|Hitachi|Zilog|MOS|PowerVR|DualSense|DualShock|SIXAXIS|Blu-ray|DVD|CD|UMD|Joy-Con|Wii Remote|Xbox Wireless Controller|Cell Broadband Engine|Emotion Engine|Graphics Synthesizer|Graphics Engine|RSX|Z80|Z80A|ARM60|ARM7TDMI|ARM9|MOS 6507|65SC02|ARM9 e ARM7|ARM9 and ARM7|CD-ROM|DVD-ROM|CD-ROM e DVD-ROM|8 GB GDDR5|8 GB DDR3))$/;
export function technicalText(s,lang){
 if(typeof s!=='string')return null;
 if(s==='Telas')return lang==='en'?'Screens':'Pantallas';
 if(technicalIdentifiers.has(s))return s.replace('ARM9 e ARM7',lang==='en'?'ARM9 and ARM7':'ARM9 y ARM7').replace('64 KB de RAM',lang==='en'?'64 KB of RAM':'64 KB de RAM');
 const hardware=hardwareText(s,lang);if(hardware)return hardware;
 const entry=dictionary.get(s);if(entry)return entry[lang];
 const label=uiStrings[lang]?.get(s);if(label)return label;
 // Keep model identifiers and measurements that contain no natural-language words.
 if(technical.test(s)&&!/[à-ÿ]|\b(?:de|da|do|dos|das|e|ou|em|para|com|bits|bytes|personalizado|interno|original)\b/i.test(s))return s;
 return null;
}
export function localizeConsole(item,lang){
 if(!['en','es'].includes(lang))return item;
 const override=item.localizations?.[lang]??{},base=seeds.get(item.id??item.slug);
 const hist=localizedConsoleHistory(item.id??item.slug,item.history,lang);
 const defaultDescription=base&&item.description===base.description&&hist?hist.paragraphs[0]:null;
 const specs=(item.specs??[]).map(([k,v])=>[technicalText(k,lang)??k,technicalText(v,lang)??v]);
 const games=(item.games??[]).map(g=>({name:g.name,reason:gameLocales[g.reason]?.[lang]??g.reason}));
 const variants=(item.variants??[]).map(v=>({...v,name:hardwareName(v.name,lang)??v.name,description:hardwareText(v.description,lang)??v.description}));
 const revisions=(item.revisions??[]).map(([k,v])=>[hardwareName(k,lang)??k,hardwareText(v,lang)??v]);
 const accessories=(item.accessories??[]).map(([k,v])=>[hardwareName(k,lang)??k,hardwareText(v,lang)??v]);
 const sources=(item.sources??[]).map((r,i)=>[lang==='en'?'Source '+(i+1):'Fuente '+(i+1),r[1]]);
 const releaseDates=(item.releaseDates??[]).map(r=>({...r,region:technicalText(r.region,lang)??r.region,
   launchPrice:technicalText(r.launchPrice,lang)??r.launchPrice}));
 const translated={...item,...override,
   description:override.description??defaultDescription??item.description,
   history:override.history??hist?.paragraphs??item.history,
   specs:override.specs??specs,games:override.games??games,sources:override.sources??sources,
   sales:override.sales??salesMap.get(item.sales)?.[lang]??item.sales,
   variants:override.variants??variants,revisions:override.revisions??revisions,
   accessories:override.accessories??accessories,releaseDates:override.releaseDates??releaseDates};
 const incomplete=Boolean(item.description&&!defaultDescription&&!override.description)||
   Boolean(item.history?.length&&!hist&&!override.history)||
   specs.some(([k,v],i)=>k===(item.specs??[])[i]?.[0]||v===(item.specs??[])[i]?.[1])||
   games.some((g,i)=>g.reason===(item.games??[])[i]?.reason)||
   variants.some((v,i)=>v.description===(item.variants??[])[i]?.description)||
   revisions.some(([k,v],i)=>k===(item.revisions??[])[i]?.[0]||v===(item.revisions??[])[i]?.[1])||
   accessories.some(([k,v],i)=>k===(item.accessories??[])[i]?.[0]||v===(item.accessories??[])[i]?.[1])||
   Boolean(item.sales&&!salesMap.has(item.sales)&&!override.sales);
 return {...translated,translationPartial:incomplete};
}
