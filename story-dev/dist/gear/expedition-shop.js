'use strict';
// The same general-store counter and consumable stacks used in Boriyeoul.
// ACTIONS.talk opens Rosie's greeting. Direct story interactions can also open the counter.
window.LeafExpeditionShop=(()=>{
 const x=1530,rangeX=80,smiths=new WeakMap();
 function install(map){
  if(map?.finale?.stage!==0)return;
  // The smith shares the shop layout, but his interaction belongs to Finale.
  // Keep it out of map.shops so a town quest or epilogue can take priority.
  if(!smiths.has(map))smiths.set(map,Object.freeze({scene:map.storyId,target:map.storyId+'_smith',
   expedition:'smith',name:'원정 대장간',x:400,y:GROUND}));
  const shops=map.shops??=[],target=map.storyId+'_general';
  if(shops.some(s=>s.target===target))return;
  const npc={x,y:GROUND,npcId:'barley_rosie',npcName:'로지 · 잡화상점',role:'잡화상점',
   line:{line:'멀리 나갈 땐 물약을 넉넉히 챙겨요.\n가까운 마을 귀환 주문서를 쓰면 이곳으로 돌아올 수 있어요.',expression:'happy'}};
  map.npcs.push(npc);
  shops.push({scene:map.storyId,target,generalStore:true,expedition:'general',npc,name:npc.npcName,x,y:GROUND,rangeX,rangeY:20});
 }
 function counter(){
  const map=MAPS[p.map],f=map?.finale;
  if(f?.stage!==0||!smiths.has(map)||!started||window.leafLoading||menuOpen||!(p.hp>0)||
     !Number.isFinite(p.x)||!Number.isFinite(p.y)||!(p.level>=30)||!window.LeafFirstJob?.advanced?.(p))return null;
  const desk=Story.shopAt();
  if(desk?.expedition==='general'&&map.shops.includes(desk))return desk;
  if(Math.abs(p.x-400)>98||Math.abs(p.y-GROUND)>=20||
     f.chapter===5&&p.story?.journal?.finale?.ended&&p.x<333)return null;
  return smiths.get(map);
 }
 function talk(){
  const at=counter();
  return !!at&&!!window.LeafGearUI?.openShop(at);
 }
 function home(map,d){
  const f=map.finale;
  if(!f?.stage||!p.secondJob)return;
  const i=MAPS.findIndex(m=>m?.finale?.chapter===f.chapter&&m.finale.stage===0),hub=MAPS[i];
  if(!hub||hub.closed||hub.returnBlocked||window.LeafSprings?.dry(hub))return;
  // Existing expedition saves predate visit stamps. A chapter ledger also proves access.
  if(d.visited[hub.storyId]||p.story.springs?.active?.[hub.spring?.id]||p.story.journal?.finale?.books?.[f.chapter])return i;
 }
 return Object.freeze({install,counter,talk,home});
})();
