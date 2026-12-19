// Original, deterministic editorial illustration for stories without licensed cover art.
import {writeFileSync} from 'node:fs';
let seed=1729;
const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const stars=Array.from({length:220},()=>`<circle cx="${(rnd()*1600).toFixed(1)}" cy="${(rnd()*400).toFixed(1)}" r="${(.35+rnd()*1.3).toFixed(1)}" fill="#d9e6ff" opacity="${(.15+rnd()*.65).toFixed(2)}"/>`).join('');
const buildings=Array.from({length:58},(_,i)=>{
 const x=530+i*20+rnd()*12,w=10+rnd()*24,h=22+rnd()*125+(i>34?rnd()*100:0),y=470-h;
 const windows=Array.from({length:Math.floor(h/9)},(_,j)=>rnd()>.35?`<path d="M${x+3} ${y+6+j*8}h${w-6}" stroke="#8fe4ff" opacity="${(.15+rnd()*.5).toFixed(2)}" stroke-width="1.2"/>`:'').join('');
 return `<g><path d="M${x} 470V${y}l${w*.7} -5 ${w*.3} 5v${h}Z" fill="url(#tower)"/><path d="M${x} ${y}l${w*.7} -5v${h}l-${w*.7} 5Z" fill="#23324d"/>${windows}<path d="M${x+w*.7} ${y-5}v${h}" stroke="#839ace" opacity=".5"/></g>`;
}).join('');
const terrain=Array.from({length:18},(_,i)=>{
 const y=493+i*15;
 return `<path d="M-40 ${y+70}Q330 ${y+3} 690 ${y+28}T1640 ${y-16}" fill="none" stroke="${i%4===0?'#81b3dc':'#526b91'}" opacity="${.13+i*.012}" stroke-width="${i%4===0?2:1}"/>`;
}).join('');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 760" preserveAspectRatio="xMidYMid slice">
<defs>
 <linearGradient id="sky" x2=".75" y2="1"><stop stop-color="#10172d"/><stop offset=".43" stop-color="#383361"/><stop offset=".72" stop-color="#a56886"/><stop offset="1" stop-color="#f3a68c"/></linearGradient>
 <radialGradient id="light"><stop stop-color="#ffcca4" stop-opacity=".8"/><stop offset=".38" stop-color="#e789a2" stop-opacity=".32"/><stop offset="1" stop-color="#9e73b8" stop-opacity="0"/></radialGradient>
 <linearGradient id="planet" x2=".8" y2="1"><stop stop-color="#cfcef5"/><stop offset=".28" stop-color="#8d86bf"/><stop offset=".65" stop-color="#413b72"/><stop offset="1" stop-color="#211e46"/></linearGradient>
 <linearGradient id="ridge" x2="0" y2="1"><stop stop-color="#655d8b"/><stop offset="1" stop-color="#2c3457"/></linearGradient>
 <linearGradient id="tower" x2="1" y2="1"><stop stop-color="#7282a7"/><stop offset=".45" stop-color="#3b5274"/><stop offset="1" stop-color="#1c233d"/></linearGradient>
 <linearGradient id="ground" x2=".3" y2="1"><stop stop-color="#4c5072"/><stop offset=".45" stop-color="#232d49"/><stop offset="1" stop-color="#10172d"/></linearGradient>
 <linearGradient id="mist" x2="0" y2="1"><stop stop-color="#efa6aa" stop-opacity=".36"/><stop offset="1" stop-color="#b494c9" stop-opacity="0"/></linearGradient>
 <clipPath id="orb"><circle cx="1120" cy="204" r="144"/></clipPath>
</defs>
<path fill="url(#sky)" d="M0 0h1600v760H0z"/>${stars}
<ellipse cx="1110" cy="393" rx="620" ry="270" fill="url(#light)"/>
<circle cx="1120" cy="204" r="151" fill="#efb7cf" opacity=".16"/>
<circle cx="1120" cy="204" r="144" fill="url(#planet)"/>
<g clip-path="url(#orb)" fill="none" stroke="#c9bbe4" opacity=".21">
 ${Array.from({length:21},(_,i)=>`<path d="M950 ${80+i*13}q180 -45 350 30" stroke-width="${2+i%3}"/>`).join('')}
</g>
<ellipse cx="1120" cy="209" rx="230" ry="28" transform="rotate(-15 1120 209)" fill="none" stroke="#e2c6d3" stroke-width="5" opacity=".65"/>
<path d="M0 432l73-38 51 10 86-79 69 59 62-28 102 65 86-49 94 42 71-59 62 42 90-63 87 60 87-35 90 34 85-70 73 43 72-29 97 60 68-43 65 22v126H0z" fill="url(#ridge)"/>
<path d="M0 445l108-33 52 12 62-46 76 54 80-30 93 49 83-37 89 41 101-44 75 36 105-37 92 39 79-32 74 32 92-40 93 28 86-29 90 46v75H0z" fill="#41496c"/>
<path d="M0 452h1600v75H0z" fill="url(#mist)"/>
${buildings}
<path d="M0 491Q370 457 700 490T1600 469v291H0z" fill="url(#ground)"/>
<path d="M-80 699Q400 465 817 505T1680 505" fill="none" stroke="#5a7f9f" stroke-width="19" opacity=".5"/>
<path d="M-80 699Q400 465 817 505T1680 505" fill="none" stroke="#9be4ed" stroke-width="2" opacity=".8"/>
${terrain}
<g transform="translate(1200 355)"><path d="M0 112l17-123 11-37 10 37 18 123Z" fill="url(#tower)"/><path d="M17-11l11-37 10 37-10 15Z" fill="#aac9df"/><path d="M28-48v160" stroke="#9be4ed" opacity=".7"/><path d="M-12 109h80l-10 9H0Z" fill="#344963"/></g>
<path d="M0 730q260-60 454-40t341 70H0z" fill="#11172b" opacity=".85"/>
</svg>`;
writeFileSync(new URL('../wp-content/themes/gameshow/design-system/game-world.svg',import.meta.url),svg);
