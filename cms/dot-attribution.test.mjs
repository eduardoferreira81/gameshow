import test from 'node:test';
import assert from 'node:assert/strict';
import {dotProfiles,selectedProfile,videoSources} from './dot-attribution.mjs';

test('profile selection uses published CMS IDs',()=>{
 const profiles=dotProfiles([{slug:'lia-vetor',payload:{title:'Maya Apex',specialty:'Corridas'}}]);
 assert.equal(selectedProfile('lia-vetor',profiles),'lia-vetor');
 assert.equal(selectedProfile('maya-apex',profiles),'');
 assert.equal(selectedProfile('unknown',profiles),'');
});
test('only embedded catalog videos are added, without duplicates',()=>{
 const url='https://www.youtube.com/watch?v=ylgT-iiYd34';
 const catalog={videos:new Map([['sega',{url,channel:'Sonic the Hedgehog',evidence:'Canal oficial'}]])};
 const document={type:'doc',content:[{type:'editorialBlock',attrs:{kind:'video',data:{url,rights:'sega'}}}]};
 assert.equal(videoSources(document,catalog).length,1);
 assert.equal(videoSources(document,catalog,[{url}]).length,0);
 assert.equal(videoSources(null,catalog).length,0);
});
