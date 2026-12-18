// Local, read-only visual fixture. Does not connect to MySQL or modify production.
import {createGameshow} from '../server/app.mjs';
import {collectionArticles,editorialMedia,critics} from '../cms/editorial-collection.mjs';
const media=new Map(editorialMedia.map(m=>[m.slug,m]));
const articles=collectionArticles.map(a=>({...a,content_type:a.type,fact_state:a.factState,
  published_at:'2026-12-18T12:00:00Z',updated_at:'2026-12-18T12:00:00Z'}));
const records={media:editorialMedia,profile:critics,release:[{slug:'mega-man-dual-override',payload:{title:'Mega Man: Dual Override',date:'2027-04-23',platforms:['Nintendo Switch 2','Nintendo Switch','PS5','PS4','Xbox Series X|S','Xbox One','PC']}}],event:[]};
const newsroom={
  publicList:async type=>type?articles.filter(a=>a.content_type===type):articles,
  publicGet:async slug=>articles.find(a=>a.slug===slug)??null,
  publicRecords:async kind=>records[kind]??[],
  publicRecord:async(kind,slug)=>(records[kind]??[]).find(r=>r.slug===slug)??null,
  publicProfileArticles:async slug=>articles.filter(a=>a.metadata.profile===slug)
};
// The fixture ranks the featured analysis first, matching the inspected public home.
articles.sort((a,b)=>Number(b.slug==='factorio-automacao')-Number(a.slug==='factorio-automacao'));
createGameshow({newsroom}).listen(Number(process.env.PORT??4173),'127.0.0.1',()=>console.log('Preview: http://127.0.0.1:'+(process.env.PORT??4173)));
