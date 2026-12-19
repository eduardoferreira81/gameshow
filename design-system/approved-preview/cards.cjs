// Gameshow Design System: shared card surfaces and editorial feature cards.
const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function surfaceClasses(kind='item', {interactive=false}={}) {
 if(!['item','panel'].includes(kind)) throw new Error('Unknown card kind');
 return 'ds-card-surface ds-card-surface--'+kind+(interactive?' ds-card-surface--interactive':'');
}
function featureCard({titleHtml,descriptionHtml,href,action}) {
 const url=escape(href);
 return `<article class="ds-surface ds-feature-card ds-interactive-card ${surfaceClasses()}" data-card-destination="${url}"><div><h3>${titleHtml}</h3><p>${descriptionHtml}</p><a class="ds-action" data-variant="primary" data-size="sm" href="${url}"><span class="ds-action__content">${escape(action)}</span></a></div></article>`;
}
function releaseCard({titleHtml,platformsHtml,day,month,href,image}) {
 const art=image?`<img src="${escape(image)}" alt="" loading="lazy">`:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12c2.5 0 3.7 2.3 4.5 6.5l.7 3.2c.5 2.4-1.6 3.5-3.2 2.1l-3.8-3.1H7.8L4 18.8c-1.6 1.4-3.7.3-3.2-2.1l.7-3.2C2.3 9.3 3.5 7 6 7Z M7 10v5m-2.5-2.5h5m6-2h.1m3 3h.1"/></svg>';
 return `<a class="ds-calendar-release ds-interactive-card ${surfaceClasses()}" href="${escape(href)}"><time datetime="${escape(day)}"><b>${escape(day.slice(8))}</b><small>${escape(month)} ${escape(day.slice(0,4))}</small></time><span class="ds-calendar-release__art${image?'':' ds-calendar-release__art--placeholder'}">${art}</span><span class="ds-calendar-release__copy"><b>${titleHtml}</b></span><span class="ds-calendar-release__platforms">${platformsHtml}</span></a>`;
}
module.exports={surfaceClasses,featureCard,releaseCard};
