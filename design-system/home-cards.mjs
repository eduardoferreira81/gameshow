// Apply the shared ContentCard frame to home section panels, retaining their
// existing section heading, icon, links and content structure.
export function frameHomeCards(html) {
 return html.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,main=>main.replace(
  /(<section\b[^>]*class="[^"]*\bds-panel\b[^"]*"[^>]*>)(\s*)(<header\b[^>]*class="[^"]*\bds-section-heading\b[^"]*"[^>]*>)/g,
  (_,section,space,heading)=>section.replace(/class="([^"]*)"/,(_,c)=>'class="'+c+' ds-content-card home-content-card"')+
   space+heading.replace(/class="([^"]*)"/,(_,c)=>'class="'+c+' ds-content-card__header"')));
}
