export const institutionalPages=[
 {id:'sobre',title:'Sobre o Gameshow',body:'O Gameshow é um portal editorial dedicado aos videogames, suas plataformas e à cultura dos jogos. A cobertura reúne notícias, análises, guias e história dos games.'},
 {id:'politica-editorial',title:'Política editorial',body:'O Gameshow identifica as fontes das matérias, verifica informações e distingue notícias, análises e publicidade. Reviews com nota exigem avaliação documentada. Correções relevantes são informadas ao leitor, com histórico mantido no CMS. Conteúdo patrocinado e links de afiliados devem ser identificados.'},
 {id:'privacidade',title:'Política de privacidade',body:''},
 {id:'termos',title:'Termos de uso',body:''},
 {id:'contato',title:'Contato',body:''}
];
export const institutionalKey=id=>'institutional-'+id;
export const institutionalPath=id=>'/'+id+'/';
export function validInstitutional(id,p){
 return institutionalPages.some(v=>v.id===id)&&p&&typeof p.title==='string'&&p.title.trim().length>0&&p.title.length<=200&&
  typeof p.body==='string'&&p.body.trim().length>=40&&p.body.length<=12000&&!/\[[^\]]+\]/.test(p.body)&&p.humanVerified===true;
}
