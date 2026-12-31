import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {z} from 'zod';
import {NewsroomError} from './newsroom.mjs';
import {createPendingTestMediaImporter} from './pending-media-import.mjs';

const bot={role:'agent',id:'grok'};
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
      return {revision:record.revision,policy:{...record.payload,imageTestMode}};
    });
    register('search_catalog','Consulta registros publicados de fontes, mídia autorizada, jogos, plataformas e equipe.',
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
    register('create_draft','Cria um rascunho. Com imageTestMode=true, envie metadata.mediaCandidates [{url,pageUrl,alt}]; o CMS importa e associa as candidatas ao rascunho, com direitos pendentes, e retorna mediaImport.',
      {article:z.record(z.string(),z.unknown()),policyRevision:z.number().int().positive()},
      async({article,policyRevision})=>importPendingMedia(await newsroom.dotCreate(article,policyRevision,'grok'),policyRevision));
    register('edit_draft','Edita somente rascunho Grok. Com imageTestMode=true, metadata.mediaCandidates [{url,pageUrl,alt}] são importadas e associadas com direitos pendentes; confira mediaImport e use a revisão retornada.',
      {slug:z.string().min(1).max(120),article:z.record(z.string(),z.unknown()),revision:z.number().int().positive(),policyRevision:z.number().int().positive()},
      async({slug,article,revision,policyRevision})=>importPendingMedia(await newsroom.dotEdit(slug,article,revision,policyRevision,'grok'),policyRevision));
    register('submit_for_review','Envia somente rascunho próprio para revisão humana.',
      {slug:z.string().min(1).max(120),revision:z.number().int().positive(),policyRevision:z.number().int().positive()},
      ({slug,revision,policyRevision})=>newsroom.dotSubmit(slug,revision,policyRevision,'grok'));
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
