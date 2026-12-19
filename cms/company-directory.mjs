// Official homepages for editorial discovery. Feed access remains disabled until reviewed.
const rows=`
ubisoft|Ubisoft|ubisoft.com
ea|Electronic Arts|ea.com
activision|Activision|activision.com
blizzard|Blizzard Entertainment|blizzard.com
bandai-namco|Bandai Namco Entertainment|bandainamcoent.com
cd-projekt|CD Projekt Red|cdprojektred.com
bethesda|Bethesda Softworks|bethesda.net
take-two|Take-Two Interactive|take2games.com
2k|2K|2k.com
warner-bros|Warner Bros. Games|warnerbrosgames.com
platinum|PlatinumGames|platinumgames.com
fromsoftware|FromSoftware|fromsoftware.jp
koei-tecmo|Koei Tecmo|koeitecmoamerica.com
atlus|Atlus|atlus.com
konami|Konami|konami.com
falcom|Nihon Falcom|falcom.co.jp
level-5|Level-5|level5.co.jp
moss|Moss|mossjp.co.jp
raizing|Eighting|8ing.co.jp
arc-system|Arc System Works|arcsystemworks.com
snk|SNK|snk-corp.co.jp
natsume|Natsume|natsume.com
nis|Nippon Ichi Software America|nisamerica.com
idea-factory|Idea Factory International|ideafintl.com
cygames|Cygames|cygames.co.jp
gumi|gumi|gu3.co.jp
colopl|COLOPL|colopl.co.jp
mixi|MIXI|mixi.co.jp
netmarble|Netmarble|netmarble.com
nexon|Nexon|nexon.com
krafton|KRAFTON|krafton.com
pearl-abyss|Pearl Abyss|pearlabyss.com
ncsoft|NCSOFT|ncsoft.com
shift-up|Shift Up|shiftup.co.kr
neowiz|NEOWIZ|neowiz.com
tencent|Tencent Games|igamecj.com
netease|NetEase Games|neteasegames.com
hoyoverse|HoYoverse|hoyoverse.com
perfect-world|Perfect World Games|perfectworld.com
game-freak|Game Freak|gamefreak.co.jp
monolith-soft|Monolith Soft|monolithsoft.co.jp
hal-laboratory|HAL Laboratory|hal-laboratory.co.jp
intelligent-systems|Intelligent Systems|intsys.co.jp
koji-pro|Kojima Productions|kojimaproductions.jp
remedy|Remedy Entertainment|remedygames.com
larian|Larian Studios|larian.com
supercell|Supercell|supercell.com
king|King|king.com
riot|Riot Games|riotgames.com
valve|Valve|valvesoftware.com
epic|Epic Games|epicgames.com
bungee|Bungie|bungie.net
insomniac|Insomniac Games|insomniac.games
naughty-dog|Naughty Dog|naughtydog.com
santa-monica|Santa Monica Studio|sms.playstation.com
guerrilla|Guerrilla|guerrilla-games.com
sucker-punch|Sucker Punch Productions|suckerpunch.com
housemarque|Housemarque|housemarque.com
machinegames|MachineGames|machinegames.com
obsidian|Obsidian Entertainment|obsidian.net
inXile|inXile Entertainment|inxile.net
double-fine|Double Fine Productions|doublefine.com
undead-labs|Undead Labs|undeadlabs.com
playground|Playground Games|playground-games.com
ninja-theory|Ninja Theory|ninjatheory.com
rare|Rare|rare.co.uk
id-software|id Software|idsoftware.com
arkane|Arkane Studios|arkane-studios.com
tango|Tango Gameworks|tangogameworks.com
neon-giant|Neon Giant|neongiant.se
devolver|Devolver Digital|devolverdigital.com
annapurna|Annapurna Interactive|annapurnainteractive.com
raw-fury|Raw Fury|rawfury.com
team17|Team17|team17.com
thunderful|Thunderful|thunderfulgames.com
focus|Focus Entertainment|focus-entmt.com
plaion|PLAION|plaion.com
deep-silver|Deep Silver|deepsilver.com
paradox|Paradox Interactive|paradoxinteractive.com
frostpunk|11 bit studios|11bitstudios.com
coffee-stain|Coffee Stain|coffeestainstudios.com
ghost-ship|Ghost Ship Games|ghostship.dk
arrowhead|Arrowhead Game Studios|arrowheadgamestudios.com
fatshark|Fatshark|fatshark.se
motion-twin|Motion Twin|motion-twin.com
ludonarrative|Ludeon Studios|ludeon.com
wube|Wube Software|factorio.com
concernedape|ConcernedApe|stardewvalley.net
subset|Subset Games|subsetgames.com
localthunk|LocalThunk|localthunk.com
megacrit|Mega Crit|megacrit.com
matt-makes-games|Maddy Makes Games|maddymakesgames.com
toby-fox|Toby Fox|undertale.com
team-cherry|Team Cherry|teamcherry.com.au
klei|Klei Entertainment|klei.com
re-logic|Re-Logic|re-logic.com
iron-gate|Iron Gate Studio|irongatestudio.se
coffee-talk|Toge Productions|togeproductions.com
chucklefish|Chucklefish|chucklefish.org
mechanist|Mechanist Games|mechanist.co
gsc|GSC Game World|gsc-game.com
4a|4A Games|4a-games.com
saber|Saber Interactive|saber.games
techland|Techland|techland.net
people-can-fly|People Can Fly|peoplecanfly.com
flying-wild|Flying Wild Hog|flyingwildhog.com
dont-nod|DON’T NOD|dont-nod.com
shiro|Shiro Games|shirogames.com
sloclap|Sloclap|sloclap.com
asobo|Asobo Studio|asobostudio.com
arkane-lyon|Arkane Lyon|arkane-lyon.com
crytek|Crytek|crytek.com
neocore|NeocoreGames|neocoregames.com
red-barrels|Red Barrels|redbarrelsgames.com
behaviour|Behaviour Interactive|bhvr.com
digital-extremes|Digital Extremes|digitalextremes.com
warframe|Warframe|warframe.com
hi-rez|Hi-Rez Studios|hirezstudios.com
motion-volition|Volition|volitiongames.com
ko-op|KO_OP|ko-op.com
tribute|Tribute Games|tributegames.com
nuuvem|Nuuvem|nuuvem.com
hoplon|Hoplon|hoplon.com
joymasher|JoyMasher|joymasher.com
rookiez|Aquiris / Epic Games Brasil|epicgames.com
behold|Behold Studios|beholdstudios.com.br
quasares|QUByte Interactive|qubyteinteractive.com
`.trim().split('\n').map(s=>s.split('|'));
const seen=new Set();
export const companyDirectory=rows.filter(([, ,host])=>{
 const key=host.replace(/^www\./,'');if(seen.has(key))return false;seen.add(key);return true;
}).map(([id,name,host])=>({slug:'company-'+id.toLowerCase(),payload:{name,url:'https://'+host+'/',kind:'primary',category:'company',enabled:false}}));
