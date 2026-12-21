// Editorial preference for recognizable, current game news. Independent projects remain eligible.
const franchises=['nintendo','playstation','ps5','ps4','xbox','steam','rockstar','grand theft auto','gta','mario','zelda','pokemon','pokémon','minecraft','call of duty','fortnite','fifa','ea sports','capcom','street fighter','resident evil','monster hunter','square enix','final fantasy','sega','sonic','ubisoft','assassins creed','bethesda','elder scrolls','fallout','doom','activision','konami','bandai namco','elden ring','fromsoftware','god of war','the last of us','halo','forza','horizon','gran turismo'];
const events=['lancamento','lancado','lanca','anuncia','anunciado','trailer','review','analise','atualizacao','expansao','release','launch','announced','update','remake','remaster'];
const normalize=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function matches(text,term){const t=normalize(term);return t.length>1&&(' '+text+' ').includes(' '+t+' ');}
export function editorialRank(item,{now=Date.now(),priorities=[]}={}){
 const title=normalize(item.title),text=normalize([item.title,item.summary,item.source].join(' '));
 const known=franchises.some(t=>matches(text,t))?35:0;
 const configured=Array.isArray(priorities)&&priorities.some(t=>typeof t==='string'&&matches(text,t))?20:0;
 const news=events.some(t=>matches(title,t))?12:0;
 const date=Date.parse(item.date??''),age=Number.isFinite(date)?Math.max(0,(now-date)/86400000):Infinity;
 const recent=age<=7?40:age<=30?25:age<=60?10:0;
 return known+configured+news+recent;
}
