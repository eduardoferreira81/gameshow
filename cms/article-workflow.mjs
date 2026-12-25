// A read-only projection of the editorial transitions; mutations remain
// protected by the authoritative newsroom checks, including revision locking.
const identity=actor=>actor.role==='agent'?'agent:'+actor.id:'human:'+actor.id;
function storedIdentity(value){
 const match=/^(admin|publisher|editor|contributor|agent):(.+)$/.exec(value??'');
 return match?(match[1]==='agent'?'agent:':'human:')+match[2]:null;
}
export function articleWorkflow(article,actor,{authorIds=new Set(),publicationBlock=null}={}){
 const {state,review}=article,role=actor.role,id=identity(actor);
 const human=['admin','publisher'].includes(role),admin=role==='admin';
 const writer=role!=='agent'||actor.id==='writer';
 const editable=writer&&(role!=='agent'||article.actor_kind==='agent')&&
  (role!=='contributor'||String(article.author_id)===actor.id);
 const canReview=(['admin','publisher','editor'].includes(role)||role==='agent'&&actor.id==='reviewer'&&article.actor_kind==='agent')&&
  (admin||!authorIds.has(id));
 const actions=[];
 let guidance='';
 if(state==='draft'){
  if(editable)actions.push('save','submit');
  if(human)actions.push('delete');
  guidance=review?.passed===false?'Parecer negativo registrado. Corrija o rascunho e envie novamente à revisão.':'Rascunho: salve as alterações e envie à revisão.';
 }else if(state==='review'){
  const reviewer=storedIdentity(review?.actor);
  const validReview=review?.passed===true&&reviewer&&(!authorIds.has(reviewer)||review.reviewOverride);
  if(!validReview){
   if(canReview)actions.push('review');
   guidance=canReview?'Registre o parecer editorial para avançar.':'Aguardando parecer de um responsável independente.';
  }else{
   const conflict=authorIds.has(id)||reviewer===id;
   if(human&&!publicationBlock&&(admin||!conflict))actions.push('approve');
   guidance=publicationBlock?'Aprovação pendente: '+publicationBlock:
    actions.includes('approve')?'Parecer positivo registrado. A matéria pode ser aprovada.':'Parecer positivo registrado. Aguardando aprovação de um responsável autorizado e independente.';
  }
  if(human)actions.push('return');
 }else if(state==='approved'){
  const current=Number(article.approved_revision)===Number(article.revision)&&!!storedIdentity(review?.approvedBy);
  if(human&&current&&!publicationBlock)actions.push('publish','schedule');
  if(human)actions.push('return');
  guidance=publicationBlock?'Publicação pendente: '+publicationBlock:!current?'Aprovação desatualizada. Devolva a matéria para nova revisão.':
   article.scheduled_at?'Publicação agendada.':'Matéria aprovada, aguardando publicação.';
 }else if(state==='published'){
  if(writer)actions.push('propose');
  if(human)actions.push('archive');
  guidance='Matéria publicada. Alterações devem ser propostas como correção.';
 }else if(state==='archived'){
  if(human)actions.push('restore','delete');
  guidance='Matéria arquivada.';
 }
 return {actions,guidance};
}
