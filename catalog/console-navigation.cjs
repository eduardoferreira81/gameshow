const defaults={
  families:{mesa:'Mesa',portatil:'Portáteis e híbridos'},
  kindFamilies:{home:'mesa',handheld:'portatil',hybrid:'portatil',microconsole:'mesa',special:'mesa'},
  defaultView:'generation',generationOrder:'descending'
};
const kinds=Object.keys(defaults.kindFamilies);
const familyIds=['mesa','portatil'];
function validNavigation(p){
 return !!p&&typeof p==='object'&&!!p.families&&!!p.kindFamilies&&
  familyIds.every(k=>typeof p.families[k]==='string'&&p.families[k].trim().length>0&&p.families[k].length<=60)&&
  kinds.every(k=>familyIds.includes(p.kindFamilies[k]))&&
  ['generation','brand'].includes(p.defaultView)&&['ascending','descending'].includes(p.generationOrder);
}
function navigation(p){return validNavigation(p)?p:defaults}
function family(kind,p){return navigation(p).kindFamilies[kind]??'mesa'}
module.exports={defaults,kinds,familyIds,validNavigation,navigation,family};
