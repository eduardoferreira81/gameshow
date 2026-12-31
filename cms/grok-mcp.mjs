import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {z} from 'zod';
import {NewsroomError} from './newsroom.mjs';
import {createPendingTestMediaImporter} from './pending-media-import.mjs';

const bot={role:'agent',id:'grok'};
const grokProfileRule='VÍNCULO DE EDITOR DO GROK: todo rascunho deve definir metadata.profile com o slug de um perfil ativo. Escolha o perfil mais próximo do foco editorial central; em listas de gêneros mistos, priorize a pauta de serviço/plataforma e não deixe o campo vazio só por não haver especialidade exata. Se não houver nenhum perfil ativo, mantenha o rascunho sem enviar à revisão e informe a pendência.';
const send=(res,status,body)=>{
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'});
  res.end(JSON.stringify(body));return true;
};
const result=value=>({content:[{type:'text',text:JSON.stringify(value)}]});
const failure=error=>({isError:true,content:[{type:'text',text:error instanceof NewsroomError?error.message:'Serviço indisponível.'}]});
const queryShape={query:z.string().max(160).optional()};
const catalogFields={
  source:['name','url','kind','category','enabled','newsChannels'],
  media:['title','assetType','assetPath','sourceUrl','proof','credit','license','alt','verified','gameSlug','gameSlugs','platformSlug','companySlug'],
  game:['title','description','companySlug','platformSlugs','imageMedia','releaseDate'],
  console:['title','maker','makerId','year','generation','kind','description','imageMedia','logoMedia'],
  profile:['title','specialty','specialties','description','active'],
};

export function createGrokMcp({newsroom,origin,pool,fetchTestImage,production=process.env.NODE_ENV==='production'||process.env.GAMESHOW_CMS_ENABLED==='yes'}){
  if(!newsroom||!/^https:\/\//.test(origin??''))throw Error('Configuração MCP do Grok inválida.');
  const importPendingMedia=createPendingTestMediaImporter({newsroom,pool,actor:bot,...(fetchTestImage?{fetchMedia:fetchTestImage}:{})});
  return async(req,res,path)=>{
    if(path!=='/mcp/grok')return false;
    if(production){
      const forwarded=String(req.headers['x-forwarded-proto']??'').split(',')[0].trim().toLowerCase();
      if(forwarded!=='https'&&!req.socket?.encrypted)return send(res,400,{error:'HTTPS_REQUIRED'});
    }
    const match=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization??'');
    let authorized=false;
    try {authorized=!!match&&await newsroom.verifyGrokMcpToken(match[1]);}catch{}
    if(!authorized)return send(res,401,{error:'UNAUTHENTICATED'});
    if(!['POST','GET','DELETE'].includes(req.method))return send(res,405,{error:'METHOD'});

    const server=new McpServer({name:'gameshow-editorial',version:'1.0.0'});
    const register=(name,description,inputSchema,handler)=>server.registerTool(name,{description,inputSchema},async input=>{
      try{return result(await handler(input));}catch(error){return failure(error);}
    });
    register('get_editorial_policy','Lê a política editorial ativa e sua revisão.',{},async()=>{
      const record=await newsroom.publicRecord('settings','editorial-policy');
      if(!record)throw Error('Política editorial indisponível.');
      const imageTestMode=await newsroom.dotImageTestMode?.()??false;
      return {revision:record.revision,policy:{...record.payload,prompt:record.payload.prompt+'\\n\\n'+grokProfileRule,imageTestMode}};
    });
    register('search_catalog','Consulta registros publicados de fontes, mídia autorizada, jogos, plataformas e equipe. Para associar editor, use o slug de um perfil ativo retornado aqui em article.metadata.profile.',
      {kind:z.enum(['source','media','game','console','profile']),...queryShape},async({kind,query=''})=>{
        const records=await newsroom.publicRecords(kind),needle=query.trim().toLocaleLowerCase('pt-BR');
        const matches=records.filter(record=>!needle||JSON.stringify([record.slug,record.payload]).toLocaleLowerCase('pt-BR').includes(needle));
        return matches.slice(0,60).map(({slug,payload,revision})=>({slug,revision,payload:Object.fromEntries(catalogFields[kind]
          .filter(key=>payload?.[key]!==undefined).map(key=>[key,payload[key]]))}));
      });
    register('find_articles','Lista matérias e estados para checagem de duplicidade; não retorna o corpo integral.',
      queryShape,async({query=''})=>{
        const items=await newsroom.dotArticleIndex(bot),needle=query.trim().toLocaleLowerCase('pt-BR');
        return items.filter(item=>!needle||[item.slug,item.title,item.summary].some(value=>String(value??'').toLocaleLowerCase('pt-BR').includes(needle)))
          .slice(0,100).map(item=>({slug:item.slug,title:item.title,summary:item.summary,state:item.state,revision:item.revision,
            type:item.content_type,factState:item.fact_state,createdAt:item.created_at,updatedAt:item.updated_at,
            editorialDate:item.metadata?.editorialDate,origin:item.metadata?.origin}));
      });
    const editorialAssignment=async slug=>{
      const article=await newsroom.get(bot,slug),profileSlug=String(article.metadata?.profile??'').trim();
      if(!profileSlug)return {status:'missing',field:'metadata.profile'};
      const profile=(await newsroom.publicRecords('profile')).find(item=>item.slug===profileSlug);
      if(!profile||profile.payload?.active===false)return {status:'invalid',profile:profileSlug};
      return {status:'assigned',profile:profileSlug,title:profile.payload?.title??profileSlug};
    };
    const confirmDraft=async value=>({...value,editorialAssignment:await editorialAssignment(value.slug)});
    register('create_draft','Cria um rascunho. Defina article.metadata.profile com o slug de um perfil ativo da equipe. Para imageTestMode=true, envie metadata.mediaCandidates [{url,pageUrl,alt}] e confira mediaImport; não diga que imagem ou editor foi associado sem status confirmado.',
      {article:z.record(z.string(),z.unknown()),policyRevision:z.number().int().positive()},
      async({article,policyRevision})=>confirmDraft(await importPendingMedia(await newsroom.dotCreate(article,policyRevision,'grok'),policyRevision)));
    register('edit_draft','Edita somente rascunho Grok. Defina article.metadata.profile com o slug de um perfil ativo da equipe. Com imageTestMode=true, metadata.mediaCandidates [{url,pageUrl,alt}] são importadas e associadas com direitos pendentes; confira mediaImport e editorialAssignment e use a revisão retornada.',
      {slug:z.string().min(1).max(120),article:z.record(z.string(),z.unknown()),revision:z.number().int().positive(),policyRevision:z.number().int().positive()},
      async({slug,article,revision,policyRevision})=>confirmDraft(await importPendingMedia(await newsroom.dotEdit(slug,article,revision,policyRevision,'grok'),policyRevision)));
    register('submit_for_review','Envia somente rascunho próprio para revisão humana; bloqueia se metadata.profile não apontar para perfil ativo da equipe.',
      {slug:z.string().min(1).max(120),revision:z.number().int().positive(),policyRevision:z.number().int().positive()},
      async({slug,revision,policyRevision})=>{
        const assignment=await editorialAssignment(slug);
        if(assignment.status!=='assigned'){
          const availableProfiles=(await newsroom.publicRecords('profile')).filter(item=>item.payload?.active!==false)
            .map(item=>({slug:item.slug,title:item.payload?.title??item.slug,specialty:item.payload?.specialty??''}));
          return {slug,submitted:false,blocked:'EDITOR_PROFILE_REQUIRED',editorialAssignment:assignment,availableProfiles};
        }
        return newsroom.dotSubmit(slug,revision,policyRevision,'grok');
      });
    register('publish_eligible','Solicita publicação autônoma. O CMS confere a permissão global e valida a matéria a cada chamada.',
      {slug:z.string().min(1).max(120),revision:z.number().int().positive(),policyRevision:z.number().int().positive()},
      ({slug,revision,policyRevision})=>newsroom.grokPublish(slug,revision,policyRevision));

    const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
    try {await server.connect(transport);await transport.handleRequest(req,res);}
    catch {if(!res.headersSent)send(res,503,{error:'MCP_UNAVAILABLE'});else res.end();}
    finally {await transport.close().catch(()=>{});await server.close().catch(()=>{});}
    return true;
  };
}
