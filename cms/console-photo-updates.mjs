// Front-facing photographs from Evan-Amos, distributed as public domain.
const replacements={
 'playstation-5':['console-preview-playstation-5.webp','Immagine_Playstation_5.jpg','PlayStation_5_and_DualSense_with_transparent_background.png'],
 'atari-2600':['console-preview-atari-2600.webp','Atari-2600-Wood-4Sw-Set.png','Atari-2600-Wood-4Sw-Set.jpg'],
 'playstation-4':['playstation-4-front.webp','PS4-Console-wDS4.png','Sony-PlayStation-4-PS4-Console-BR.jpg'],
 'xbox-one':['xbox-one-front.webp','Xbox-One-Console-FL.png','Xbox-One-Console-BR.jpg'],
 'xbox':['xbox-front.webp','Xbox-Console-Set.png','Xbox-Console-Set.png']
};
// Already-installed front photographs are replaced in place by genuine transparent photos.
const transparentFront={
 'playstation-4':{old:'Sony-PlayStation-4-PS4-Console-FL.jpg',width:1200,height:600},
 'xbox-one':{old:'Xbox-One-Console-FL.jpg',width:1200,height:755,credit:'Evan-Amos / Vanamo Online Game Museum · Gunnar.offel (recorte)'},
 'xbox':{old:'Xbox-Console-Front.jpg',width:1200,height:550}
};
export function updatedConsolePhoto(slug,image){
 const row=replacements[slug];
 if(!row||!image)return image;
 const [file,source,previous]=row;
 const front=transparentFront[slug];
 const legacy=image.source?.endsWith('/File:'+previous)&&(!front||image.path==='/assets/next-level/media/'+slug+'.webp');
 const installed=front&&image.path==='/assets/next-level/media/'+file&&image.source?.endsWith('/File:'+front.old);
 if(!legacy&&!installed)return image;
 // The original Xbox source is also the replacement source; avoid repeat updates.
 if(front&&image.path==='/assets/next-level/media/'+file&&image.source?.endsWith('/File:'+source))return image;
 const attribution=slug==='playstation-5'?{credit:'Gianlupisa1',license:'CC BY-SA 4.0 · fundo removido',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',width:742,height:1200}:
   slug==='atari-2600'?{credit:'Evan-Amos / Vanamo Online Game Museum',license:'Domínio público (fotografia)',width:850,height:520}:
   {credit:'Evan-Amos / Vanamo Online Game Museum',license:'Domínio público (fotografia)',width:1200,height:850};
 return {...image,path:'/assets/next-level/media/'+file,source:'https://commons.wikimedia.org/wiki/File:'+source,
   ...attribution,...(front?{width:front.width,height:front.height,...(front.credit?{credit:front.credit}:{})}:{})};
}
