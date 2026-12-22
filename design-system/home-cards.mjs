import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {htmlToDOM,domToReact} from 'html-react-parser';
import {ContentCardHeader} from './content-card.mjs';

// Adapt the approved home template to the shared Card header contract.
// Existing section content and links remain intact.
export function frameHomeCards(html) {
 return html.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,main=>main.replace(
  /(<section\b[^>]*class="[^"]*\bds-panel\b[^"]*"[^>]*>)(\s*)(<header\b[^>]*class="[^"]*\bds-section-heading\b[^"]*"[^>]*>[\s\S]*?<\/header>)/g,
  (whole,section,space,heading)=>{
   const node=htmlToDOM(heading,{lowerCaseAttributeNames:false})[0];
   const children=node.children??[],title=children.find(n=>n.name==='h2');
   if(!title)return whole;
   const icon=children.find(n=>(n.attribs?.class??'').split(/\s+/).includes('ds-section-icon'));
   const action=children.find(n=>n.name==='a');
   const header=renderToStaticMarkup(React.createElement(ContentCardHeader,{
    title:domToReact(title.children??[]),icon:icon?domToReact([icon]):null,
    action:action?domToReact([action]):null,section:true
   }));
   return section.replace(/class="([^"]*)"/,(_,c)=>'class="'+c+' ds-content-card home-content-card"')+space+header;
  }));
}
