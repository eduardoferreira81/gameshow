import {createHash} from 'node:crypto';
import {fetchImage,imageDimensions} from './dot-test-image-fetch.mjs';
import {storeDatabaseMedia} from './media-storage.mjs';

const safeFailureCode=error=>{
  const code=String(error?.message??'');
  return ['image_redirect_limit','invalid_image_url','private_address','image_redirect_invalid','image_status',
    'image_too_large','unsupported_image','image_timeout','INVALID_MEDIA_DIRECTORY','INVALID_UPLOAD'].includes(code)
    ?code:'IMPORT_FAILED';
};

export function createPendingTestMediaImporter({newsroom,pool,actor,fetchMedia=fetchImage,maxCandidates=6}) {
  if(!newsroom||!actor||!Number.isInteger(maxCandidates)||maxCandidates<1||maxCandidates>24)
    throw Error('Configuração de importação de mídia inválida.');
  return async function importPendingMedia(result,policyRevision) {
    if(!result?.slug)return result;
    const response=(status,extra={})=>({...result,mediaImport:{status,imported:0,associated:0,failed:[],rights:'unverified',...extra}});
    if(!await newsroom.dotImageTestMode?.())return response('disabled');
    if(!pool)return response('unavailable');
    const article=await newsroom.get(actor,result.slug);
    const candidates=(article.metadata.mediaCandidates??[]).slice(0,maxCandidates);
    if(!candidates.length)return response('no_candidates');
    const records=[];
    for(let offset=0;offset<=10000000;offset+=500) {
      const page=await newsroom.records(actor,'media',offset);
      records.push(...page);
      if(page.length<500)break;
    }
    const byUrl=new Map(records.filter(item=>item.state!=='archived'&&item.payload?.sourceUrl)
      .map(item=>[item.payload.sourceUrl,item]));
    const attached=[],failed=[];
    let imported=0;
    for(const candidate of candidates) {
      try {
        let item=byUrl.get(candidate.url);
        if(!item) {
          const {bytes,ext}=await fetchMedia(candidate.url);
          const dimensions=imageDimensions(bytes,ext);
          const assetPath=await storeDatabaseMedia(pool,bytes,ext);
          const slug='discovered-'+createHash('sha256').update(candidate.url).digest('hex').slice(0,40);
          const registered=await newsroom.registerDiscoveredMedia(actor,slug,{
            title:(candidate.alt||article.title).slice(0,180),assetPath,sourceUrl:candidate.url,proof:candidate.pageUrl,
            credit:'Fonte: '+new URL(candidate.pageUrl).hostname,alt:(candidate.alt||article.title).slice(0,220),
            imageWidth:dimensions.width,imageHeight:dimensions.height,sizeBytes:bytes.length
          });
          item={slug:registered?.slug??slug,payload:{assetPath},state:registered?.state??'draft'};
          byUrl.set(candidate.url,item);
          if(registered?.created!==false)imported++;
        }
        attached.push({media:item.slug,caption:'Fonte: '+new URL(candidate.pageUrl).hostname,
          alt:candidate.alt||article.title,after:null});
      } catch(error) {
        failed.push({url:candidate.url,code:safeFailureCode(error)});
      }
    }
    if(!attached.length)return {...result,mediaImport:{status:'failed',imported:0,associated:0,failed,rights:'unverified',pending:true}};
    const items=[...(article.metadata.mediaItems??[])];
    for(const item of attached)if(!items.some(existing=>existing.media===item.media)&&items.length<12)items.push(item);
    const cover=article.metadata.media||attached[0]?.media||'';
    let document=article.metadata.document;
    if(document?.content) {
      const existing=new Set(document.content.filter(node=>node.type==='editorialImage').map(node=>node.attrs?.media));
      const inserts=attached.filter(item=>item.media!==cover&&!existing.has(item.media))
        .map(item=>({type:'editorialImage',attrs:{media:item.media,caption:item.caption,alt:item.alt}}));
      const originalLength=document.content.length,content=[...document.content];
      for(const [index,image] of inserts.entries()) {
        const position=Math.min(content.length,Math.ceil((index+1)*originalLength/(inserts.length+1))+index);
        content.splice(position,0,image);
      }
      document={...document,content};
    }
    const updated=await newsroom.dotEdit(result.slug,{
      ...article,metadata:{...article.metadata,...(document?{document}:{}),media:cover,mediaLayout:'inline',mediaItems:items}
    },result.revision,policyRevision,actor.id);
    return {...updated,mediaImport:{status:failed.length?'partial':'imported',imported,associated:attached.length,slugs:attached.map(item=>item.media),
      failed,rights:'unverified',pending:true}};
  };
}
