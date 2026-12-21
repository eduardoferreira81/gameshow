// Front-facing photographs from Evan-Amos, distributed as public domain.
const replacements={
 'playstation-4':['playstation-4-front.webp','Sony-PlayStation-4-PS4-Console-FL.jpg','Sony-PlayStation-4-PS4-Console-BR.jpg'],
 'xbox-one':['xbox-one-front.webp','Xbox-One-Console-FL.jpg','Xbox-One-Console-BR.jpg'],
 'xbox':['xbox-front.webp','Xbox-Console-Front.jpg','Xbox-Console-Set.png']
};
export function updatedConsolePhoto(slug,image){
 const row=replacements[slug];
 if(!row||!image)return image;
 const [file,source,previous]=row;
 if(!image.source?.endsWith('/File:'+previous))return image;
 return {...image,path:'/assets/next-level/media/'+file,source:'https://commons.wikimedia.org/wiki/File:'+source,
   credit:'Evan-Amos / Vanamo Online Game Museum',license:'Domínio público (fotografia)',width:1200,height:850};
}
