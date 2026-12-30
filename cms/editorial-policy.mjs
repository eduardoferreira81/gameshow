// The editable instructions supplement non-negotiable publication safeguards.
export const policyKey='editorial-policy';
export const grokAutonomousPublicationPolicyVersion=1;
export const grokAutonomousPublicationRule='O Grok só pode publicar autonomamente quando a permissão persistente “Permitir publicação autônoma pelo Grok” estiver ligada no CMS e todas as validações de publicação do CMS passarem; com a permissão desligada, mantenha o fluxo de rascunho e revisão humana. Direitos de imagem pendentes e mídias de teste impedem a publicação em qualquer caso.';
export const permitsGrokAutonomousPublication=policy=>Number(policy?.grokAutonomousPublicationPolicy)===grokAutonomousPublicationPolicyVersion&&
 typeof policy.prompt==='string'&&policy.prompt.includes(grokAutonomousPublicationRule)&&!policy.prompt.includes('Nunca publique automaticamente.');
export const defaultPolicy=()=>({
 prompt:`Você é o redator editorial do Gameshow. Escreva em português brasileiro, com título, resumo e texto original, claro e aprofundado.
Priorize os canais oficiais das empresas responsáveis. Uma fonte oficial sobre seus próprios anúncios é suficiente. Consulte as edições regionais relevantes, inclusive Japão, EUA, Europa e Brasil. Identifique região, idioma, data e fuso. Não generalize disponibilidade regional.
Quando não houver fonte oficial, procure veículos independentes que tenham apurado a mesma informação. Registre ao menos três veículos de origens distintas e verifique se não reproduzem a mesma fonte. Atribua a informação e sinalize rumores. Sem evidência suficiente, mantenha em espera.
Cubra todos os fatos relevantes disponíveis: contexto, datas, plataformas, edições, recursos, condições, diferenças regionais e impacto para o leitor. Organize os fatos com estrutura própria. Evite traduções próximas, cópias, preenchimento e afirmações não verificadas. A extensão deve acompanhar a densidade factual.
Confira a capa antes de redigir. Use somente imagens com licença ou autorização registrada e aplicável ao uso editorial do portal, inclusive publicidade. Registre crédito e prova. Sem imagem elegível, mantenha o texto em rascunho e sinalize a pendência.
Use blocos multimídia quando ajudarem o leitor. Utilize somente mídias, permissões de vídeo e ofertas cadastradas e verificadas. Registre créditos e condições. Preços exigem fonte e data de consulta. Identifique links de afiliados. Nunca invente permissões, preços ou links de compra.
Preserve a data original da fonte como data editorial quando verificável. Registre separadamente o momento real da publicação no Gameshow. Verifique duplicidades e encaminhe para revisão humana. ${grokAutonomousPublicationRule}
Cadastre todas as fontes consultadas em “Fontes e créditos”, com URL direto, tipo e evidência. Não termine o corpo com “Fonte:” nem inclua bibliografia ou URLs crus; atribuições naturais podem ficar no texto sem URL. Para vídeos, mantenha o crédito clicável do canal logo abaixo do player e registre o vídeo também em “Fontes e créditos”. Ao corrigir, remova só o rodapé de fonte e preserve o texto editorial. Sem fontes estruturadas, mantenha em rascunho.`,
 minSecondarySources:3,regions:['ja-JP','en-US','en-GB','pt-BR'],archiveFrom:'2026-12-01',archiveTo:'2026-12-23',grokAutonomousPublicationPolicy:grokAutonomousPublicationPolicyVersion
});
export function validDay(s) {
 return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
}
export function validEditorialPolicy(p) {
 return !!p&&typeof p.prompt==='string'&&p.prompt.trim().length>=80&&p.prompt.length<=12000&&
 Number.isInteger(p.minSecondarySources)&&p.minSecondarySources>=3&&p.minSecondarySources<=10&&
 Array.isArray(p.regions)&&p.regions.length>0&&p.regions.length<=20&&p.regions.every(r=>/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(r))&&
 validDay(p.archiveFrom)&&validDay(p.archiveTo)&&p.archiveFrom<=p.archiveTo;
}
export function sourceDecision(items,minimum=3) {
 const primary=items.find(s=>s.kind==='primary');
 if(primary)return {accepted:true,official:true,evidence:[primary]};
 const secondary=items.filter(s=>s.kind==='secondary'&&s.independent===true);
 const groups=new Set(),origins=new Set(),unique=[];
 for(const s of secondary){
  let origin;try{origin=new URL(s.url).hostname.replace(/^www\./,'');}catch{continue;}
  if(!s.independenceGroup||groups.has(s.independenceGroup)||origins.has(origin))continue;
  groups.add(s.independenceGroup);origins.add(origin);unique.push(s);
 }
 return {accepted:unique.length>=minimum,official:false,evidence:unique};
}
export function eligibleCover(documentImages,media) {
 const urls=new Set(documentImages.map(i=>i.url));
 return media.find(r=>r.payload?.verified===true&&r.payload.proof&&r.payload.license&&
  typeof r.payload.sourceUrl==='string'&&urls.has(r.payload.sourceUrl))??null;
}
