import {createHash,timingSafeEqual} from 'node:crypto';
import {NewsroomError} from './newsroom.mjs';
import {fetchImage,imageDimensions} from './dot-test-image-fetch.mjs';
import {storeDatabaseMedia} from './media-storage.mjs';
import {createDotCoverage} from './dot-coverage.mjs';

// Disabled unless a 256-bit token hash is explicitly provisioned in hosting.
export function createDotConnector({newsroom,tokenHash,origin,pool,fetchTestImage=fetchImage,coverageService,collectPage}) {
  const actor={role:'agent',id:'writer'};
  const coverage=coverageService??(pool?createDotCoverage(pool):null);
  async function importTestMedia(result,policyRevision) {
    if(!pool||!result.slug||!await newsroom.dotImageTestMode?.())return result;
    const article=await newsroom.get(actor,result.slug);
    const candidates=(article.metadata.mediaCandidates??[]).slice(0,6);
    if(!candidates.length)return result;
    const all=[];
    for(let offset=0;offset<=10000000;offset+=500){const page=await newsroom.records(actor,'media',offset);all.push(...page);if(page.length<500)break;}
    const byUrl=new Map(all.filter(r=>r.state!=='archived'&&r.payload?.sourceUrl).map(r=>[r.payload.sourceUrl,r]));
    const attached=[],failed=[];
    for(const candidate of candidates){
      try {
        let item=byUrl.get(candidate.url);
        if(!item){
          const {bytes,ext}=await fetchTestImage(candidate.url),dimensions=imageDimensions(bytes,ext);
          const assetPath=await storeDatabaseMedia(pool,bytes,ext);
          const slug='discovered-'+createHash('sha256').update(candidate.url).digest('hex').slice(0,40);
          await newsroom.registerDiscoveredMedia(actor,slug,{title:(candidate.alt||article.title).slice(0,180),assetPath,
            sourceUrl:candidate.url,proof:candidate.pageUrl,credit:'Fonte: '+new URL(candidate.pageUrl).hostname,
            alt:(candidate.alt||article.title).slice(0,220),imageWidth:dimensions.width,imageHeight:dimensions.height,sizeBytes:bytes.length});
          item={slug,payload:{assetPath},state:'draft'};byUrl.set(candidate.url,item);
        }
        attached.push({media:item.slug,caption:'Fonte: '+new URL(candidate.pageUrl).hostname,alt:candidate.alt||article.title,after:null});
      } catch {failed.push(candidate.url);}
    }
    if(!attached.length)return {...result,mediaImport:{imported:0,failed,rights:'unverified'}};
    const items=[...(article.metadata.mediaItems??[])];
    for(const item of attached)if(!items.some(v=>v.media===item.media)&&items.length<12)items.push(item);
    const cover=article.metadata.media||attached[0].media;
    let document=article.metadata.document;
    if(document?.content){
      const existing=new Set(document.content.filter(n=>n.type==='editorialImage').map(n=>n.attrs.media));
      const inserts=attached.filter(i=>i.media!==cover&&!existing.has(i.media)).map(i=>({type:'editorialImage',attrs:{media:i.media,caption:i.caption,alt:i.alt}}));
      const content=[...document.content];
      for(const [index,image] of inserts.entries())content.splice(Math.min(content.length,Math.ceil((index+1)*content.length/(inserts.length+1))),0,image);
      document={...document,content};
    }
    const updated=await newsroom.dotEdit(result.slug,{...article,metadata:{...article.metadata,
      ...(document?{document}:{}),media:cover,mediaLayout:'inline',mediaItems:items}},result.revision,policyRevision);
    return {...updated,mediaImport:{imported:attached.length,failed,rights:'unverified'}};
  }
  const send=(res,status,body)=>{
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(JSON.stringify(body));return true;
  };
  return async (req,res,path)=>{
    if(!path.startsWith('/api/cms/dot/'))return false;
    let config;
    try {config=await newsroom.dotConnectorConfig?.();}catch{return send(res,503,{error:'UNAVAILABLE'});}
    if(path==='/api/cms/dot/challenge'&&req.method==='GET')return config?.nonce?send(res,200,{nonce:config.nonce}):send(res,404,{error:'NOT_FOUND'});
    const currentHash=config===undefined?tokenHash:config?.hash;
    if(typeof currentHash!=='string'||!/^[a-f0-9]{64}$/.test(currentHash))return send(res,404,{error:'NOT_FOUND'});
    const match=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization??'');
    const actual=createHash('sha256').update(match?.[1]??'').digest();
    if(!match||!timingSafeEqual(actual,Buffer.from(currentHash,'hex')))return send(res,401,{error:'UNAUTHENTICATED'});
    try {
      const op=path.slice('/api/cms/dot/'.length),url=new URL(req.url,origin);
      if(req.method==='GET'){
        if(op==='policy'){
          const record=await newsroom.publicRecord('settings','editorial-policy');
          const imageTest=await newsroom.dotImageTestMode?.()??false;
          const policy=imageTest&&record?{...record.payload,imageTestMode:true,prompt:record.payload.prompt+'\nMODO DE TESTE ATIVO: para rascunhos privados, imagens sem autorização podem ser usadas como candidatas com direitos pendentes. Para uma imagem nova ainda não cadastrada, envie metadata.media como string vazia e metadata.mediaCandidates como lista com url HTTPS direta da imagem, pageUrl HTTPS da origem e alt descritivo. O CMS tentará importar as imagens para a biblioteca, vincular capa e imagens ao texto e marcar os direitos como pendentes. Confira mediaImport para identificar falhas. A autorização segue pendente de comprovação. Nunca publique; revisão humana e validação de direitos continuam obrigatórias.'}:record?.payload;
          return record?send(res,200,{policy,revision:record.revision}):send(res,503,{error:'POLICY_UNAVAILABLE'});
        }
        if(op==='coverage')return coverage?send(res,200,url.searchParams.get('runId')?await coverage.get(url.searchParams.get('runId')):await coverage.latest()):send(res,503,{error:'UNAVAILABLE'});
        if(op==='articles')return send(res,200,await newsroom.dotArticleIndex(actor));
        if(op==='records'){
          const kind=url.searchParams.get('kind');
          if(!['source','media','game','console'].includes(kind))return send(res,400,{error:'INVALID'});
          if(kind==='source'){
            const items=[];
            for(let offset=0;offset<=10000000;offset+=500){
              const page=await newsroom.records(actor,kind,offset);items.push(...page);
              if(page.length<500)return send(res,200,items);
            }
            return send(res,503,{error:'SOURCE_CATALOG_LIMIT'});
          }
          if(kind==='media'&&await newsroom.dotImageTestMode?.()){
            const [items,authorized]=await Promise.all([newsroom.records(actor,kind,0),newsroom.publicRecords(kind)]);
            const eligible=new Set(authorized.filter(item=>item.payload?.policyId&&item.payload?.credit).map(item=>item.slug));
            return send(res,200,items.filter(item=>item.state!=='archived').map(item=>({...item,imageRightsPending:!eligible.has(item.slug)})));
          }
          return send(res,200,kind==='media'?(await newsroom.publicRecords(kind)).filter(item=>item.payload?.policyId&&item.payload?.credit):await newsroom.records(actor,kind,0));
        }
        return send(res,404,{error:'NOT_FOUND'});
      }
      if(req.method!=='POST')return send(res,405,{error:'METHOD'});
      if(!['create','edit','submit','coverage-start','coverage-record','coverage-queue','coverage-collect','coverage-advance','coverage-resume','coverage-finish'].includes(op))return send(res,404,{error:'NOT_FOUND'});
      if(req.headers['content-type']?.split(';')[0].trim()!=='application/json')return send(res,400,{error:'INVALID'});
      let size=0;const chunks=[];
      for await(const chunk of req){size+=chunk.length;if(size>128*1024)return send(res,413,{error:'TOO_LARGE'});chunks.push(chunk);}
      let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return send(res,400,{error:'INVALID'});}
      if(!body||typeof body!=='object'||Array.isArray(body))return send(res,400,{error:'INVALID'});
      if(op.startsWith('coverage-')){
        if(!coverage)return send(res,503,{error:'UNAVAILABLE'});
        if(op==='coverage-collect'){
          const collectCoveragePage=collectPage??(await import('./dot-discovery.mjs')).collectCoveragePage;
          return send(res,200,await collectCoveragePage({coverage,runId:body.runId,revision:body.revision,slug:body.slug,url:body.url}));
        }
        if(op==='coverage-advance'){
          const {advanceCoveragePage}=await import('./dot-discovery.mjs');
          return send(res,200,await advanceCoveragePage({coverage,runId:body.runId,revision:body.revision}));
        }
        const value=op==='coverage-start'?await coverage.start():op==='coverage-record'?await coverage.record(body.runId,body.revision,body.items):op==='coverage-queue'?await coverage.queue(body.runId,body.revision,body.items):op==='coverage-resume'?await coverage.resume(body.runId,body.revision):await coverage.finish(body.runId,body.revision);
        return send(res,200,value);
      }
      let result=op==='create'?await newsroom.dotCreate(body.article,body.policyRevision):op==='edit'?await newsroom.dotEdit(body.slug,body.article,body.revision,body.policyRevision):await newsroom.dotSubmit(body.slug,body.revision,body.policyRevision);
      if(op!=='submit'&&pool)try{result=await importTestMedia(result,body.policyRevision);}catch{result={...result,mediaImport:{imported:0,error:'IMPORT_FAILED',rights:'unverified'}};}
      return send(res,200,result);
    } catch(error) {
      const code=error instanceof NewsroomError?error.code:'UNAVAILABLE';
      return send(res,({INVALID:400,FORBIDDEN:403,NOT_FOUND:404,CONFLICT:409,BLOCKED:422})[code]??503,{error:code,message:error instanceof NewsroomError?error.message:'Serviço indisponível.'});
    }
  };
}
