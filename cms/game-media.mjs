// Explicit associations for the editorial collection imported before game links existed.
const collectionGames={
 'collection-stk':'supertuxkart','collection-stk2':'supertuxkart',
 'collection-0ad':'0ad','collection-supertux':'supertux','collection-freeciv':'freeciv',
 'collection-openttd':'openttd','collection-factorio-14':'factorio',
 'collection-factorio-19':'factorio','collection-factorio-21':'factorio'
};
export function mediaGames(record){
 const p=record?.payload??{};
 return [...new Set([p.gameSlug,...(Array.isArray(p.gameSlugs)?p.gameSlugs:[]),...(Array.isArray(record?.gameSlugs)?record.gameSlugs:[]),collectionGames[record?.slug]].filter(Boolean))];
}
export function gameMediaRecords(records,game){
 return records.filter(r=>r.state==='published'&&r.payload?.verified&&r.payload.proof&&r.payload.license&&mediaMatchesGame(r,game));
}
export function mediaMatchesGame(record,game){
 return Boolean(game)&&[...mediaGames(record),...(record?.gameSlugs??[])].includes(game);
}

export function mediaPlatform(record){return record?.payload?.platformSlug||'';}
export function mediaMatchesPlatform(record,platform){
 return !platform||mediaPlatform(record)===platform;
}
export function mediaOrganization(record,games){
 const game=games.get(mediaGames(record)[0]);
 return {company:record?.payload?.companySlug||game?.payload?.companySlug||'',platform:mediaPlatform(record),game:mediaGames(record)[0]||''};
}
