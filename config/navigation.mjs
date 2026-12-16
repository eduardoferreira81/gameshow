export const navigationSections = Object.freeze(Object.fromEntries([
  ['noticias','Notícias'],['reviews','Reviews'],['analises','Análises'],['guias','Guias'],
  ['lancamentos','Lançamentos'],['retro-lab','Retro Lab'],['hardware','Hardware'],
  ['consoles','Consoles'],['redacao','Redação'],
]));
export const defaultNavigation = Object.freeze(Object.keys(navigationSections));
export function validNavigation(sections) {
  return Array.isArray(sections) && sections.length >= 2 && sections.length <= defaultNavigation.length
    && [...sections].every(key=>typeof key==='string'&&Object.hasOwn(navigationSections,key))
    && new Set(sections).size===sections.length;
}
