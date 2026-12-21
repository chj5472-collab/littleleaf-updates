'use strict';
// Story fields after the crystal forest. World Y is measured from the starting viewport.
const AscentFields=(()=>{
 const specs=[
  ['mistVale','물안개 계곡','sunleafMorning',[
   [[460,750,420,570,750,450],[1,2,1,1,2,1]],
   [[815,515,680,470,860,560],[3,4,5,4,3,4]],
   [[490,940,560,825,605,480],[6,7,8,9,8,7]]]],
  ['mapleDusk','해질녘 단풍숲','windForest',[
   [[620,400,870,460,430,620],[2,1,2,11,2,1]],
   [[515,800,605,490,550,940],[5,4,3,4,5,4]],
   [[470,595,450,765,495,640,440],[7,8,9,10,9,8,7]]]],
  ['whisperWood','속삭이는 고목숲','windForest',[
   [[380,640,410,500,390,555,465],[1,2,11,2,1,2,1]],
   [[660,485,920,535,835,565],[4,3,4,5,4,3]],
   [[890,500,545,925,440,600],[10,9,8,7,6,7]]]],
  ['darkSanctum','검게 물든 성소','starCrystal',[
   [[710,490,1040,490,710],[1,2,11,2,1]],
   [[460,590,475,800,475,590,460],[3,4,5,4,5,4,3]],
   [[510,680,455,810,455,510,430],[7,8,9,10,9,8,7]]]]
 ];
 const Y=[574,474,374,-124,-224,-324,-694,-794,-894,-994,-1094,274];
 const quiet=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const {round,sin}=Math;
 let deck,active;
 function image(name){const i=new Image();i.decoding='async';i.src='assets/story/ascent/'+name+'.webp';return i}
 function images(k){
  if(active?.k!==k)active={k,images:[image(k),deck??=image('decks')]};
  return active.images;
 }
 function layout(rows,width){
  const platforms=[],climbs=[];
  const bands=rows.map(([widths,levels],band)=>{
   const inset=band?80:340;
   const gap=Math.floor((width-widths.reduce((a,b)=>a+b)-2*inset)/(widths.length-1));
   let x=inset;
   return widths.map((w,i)=>{
    const b={x,y:Y[levels[i]],w};platforms.push(b);x+=w+gap;return b;
   });
  });
  // Place each knot on a broad overlap, never above a gap.
  for(let j=1;j<3;j++)for(const target of (j===1?[570,2060,3710]:[940,2530,4020])){
   const options=[];
   for(const a of bands[j-1])for(const b of bands[j]){
    const l=Math.max(a.x,b.x)+94,r=Math.min(a.x+a.w,b.x+b.w)-94;
    if(l>r)continue;
    const x=Math.max(l,Math.min(target,r));
    options.push({x,top:b.y,bottom:a.y,cost:Math.abs(x-target)+.64*(a.y-b.y)});
   }
   const {x,top,bottom}=options.sort((a,b)=>a.cost-b.cost)[0];
   climbs.push({x,top,bottom,id:'ascent-'+climbs.length,type:'rope'});
  }
  return {platforms,climbs};
 }
 const tops=[96,327,567,811],depths=[135,155,156,165];
 function surface(g,k,art,x,y,w,ground=false){
  const height=ground?Math.min(154,depths[k]):Math.min(94,Math.round(42+w*.053));
  // Preserve both end caps, varying the middle crop for shorter shelves.
  const srcW=Math.min(1488,Math.round(w*1.95)),end=ground?0:55;
  const cap=round(w*end/srcW),sy=tops[k],h=depths[k];
  if(end){
   g.drawImage(art,23,sy,end,h,x,y,cap,height);
   g.drawImage(art,1511-end,sy,end,h,x+w-cap,y,cap,height);
  }
  const sx=ground?135:23+end,sw=ground?1260:srcW-2*end;
  g.drawImage(art,sx,sy,sw,h,x+cap,y,w-cap*2,height);
 }
 function ambience(g,k,t,view,dy,span){
  const colors=['#eaffff','#ffae2c','#adfcfb','#eaccff'];
  for(let i=0;i<43;i++){
   const x=round(((i*733+165+sin(i+t*.6)*42-view*.7)%1600+1600)%1600)-100;
   if(x<0||x>span)continue;
   const y=round(((i*191+dy*.52+(k===1?42:-13)*t)%820+820)%820)-50;
   g.globalAlpha=.58+.34*sin(i+t*2);
   if(k===1||k===2&&i%3===0){
    g.save();g.translate(x,y);g.rotate(i+sin(i+t)*1.4);
    g.fillStyle=k===2?'#100e26':i%2?'#a12e15':'#e15012';
    g.fillRect(-5,-2,10,4);g.fillRect(-3,-4,5,7);
    g.fillStyle=k===2?'#464058':colors[k];g.fillRect(-4,-2,6,2);g.fillRect(4,1,4,1);g.restore();
   }else{
    g.fillStyle=colors[k];g.fillRect(x,y,3,3);
    if(i%4===0){g.fillRect(x-2,y+1,7,1);g.fillRect(x+1,y-2,1,7)}
   }
  }
  g.globalAlpha=1;
 }
 function field(k,map){
  function draw(g,view,span,time,state,dy=0){
   const [bg,art]=images(k);
   if(!bg.naturalWidth||!art.naturalWidth)return false;
   const t=quiet.matches?0:time;
   // One source pixel per world-canvas pixel. Scroll the spare sky and
   // valley independently of the collision layer, including at both limits.
   const bw=bg.naturalWidth,bh=bg.naturalHeight;
   const u=Math.max(0,Math.min(1,view/Math.max(1,map.width-span)));
   const v=1-Math.max(0,Math.min(1,dy/Math.max(1,-map.cameraTop)));
   const h=Math.min(720,592+dy);
   g.save();g.imageSmoothingEnabled=false;
   const sx=round((bw-span)*u),sy=round((bh-720)*v)+720-h;
   g.drawImage(bg,sx,sy,span,h,0,0,span,h);
   g.imageSmoothingEnabled=true;
   g.fillStyle=['#0c526721','#491e3c27','#020e2014','#1a0b322f'][k];g.fillRect(0,0,span,720);
   ambience(g,k,t,view,dy,span);
   g.translate(-view,dy);
   if(dy<=146){
    g.fillStyle=['#263f38','#3c1b21','#0d1020','#221832'][k];g.fillRect(view,588,span,132);
    for(let x=Math.floor(view/900)*900;x<view+span;x+=900)surface(g,k,art,x,574,901,true);
    const shade=g.createLinearGradient(0,601,0,720);shade.addColorStop(0,'#06052100');shade.addColorStop(1,'#08061abb');
    g.fillStyle=shade;g.fillRect(view,601,span,119);
   }
   for(const b of map.platforms){
    if(b.x+b.w<view||b.x>view+span||b.y+dy>720||b.y+dy< -98)continue;
    surface(g,k,art,b.x,b.y,b.w);
   }
   g.restore();return true;
  }
  return {images:()=>typeof AscentHunt==="undefined"?images(k):[...images(k),AscentHunt.image(k)],enter:()=>images(k),draw,shadow:WindForest.shadow,slime:()=>false,burst(){},sign:WindForest.sign};
 }
 function install(maps,ids){
  if(ids.mistVale!=null)return;
  const {width,height}=maps[ids.wind];
  const chain=['windhaven','mushroom','crystal'];
  specs.forEach(([storyId,name,music,rows],k)=>{
   const {platforms,climbs}=layout(rows,width);
   const map={ascent:k,storyId,name,music,width,height,cameraTop:720-height,platforms,min:7+k,range:'Lv.'+(7+k),skin:0,hp:1,xp:0,touch:0,goal:0};
   map.leafField=field(k,map);
   TerrainTraversal.install(map,{climbs,movers:[]});
   ids[storyId]=maps.push(map)-1;chain.push(storyId);
  });
  chain.splice(4,0,'camp');
  if(ids.cave!=null){
   // Reuse the saved cave slot. Only the sanctum is adjacent to this arena.
   const links=Windhaven.data.links;
   for(let j=links.length-1;j>=0;j--)if(links[j].from==='cave'&&links[j].to==='crystal')links.splice(j,1);
   chain.push('cave');
   Object.assign(maps[ids.cave],{min:10,range:'Lv.10 · 보스',mob:'잠식된 이끼거북',hp:396,touch:12});
  }
  for(const [i,id] of ['mushroom','crystal'].entries()){
   Object.assign(maps[ids[id]],{huntLevel:i+5,min:i+5,range:'Lv.'+(i+5)});
  }
  for(let i=1;i<chain.length;i++){
   const a=chain[i-1],b=chain[i],right=maps[ids[a]].width-150;
   for(const [from,to,x,dir,arrival] of [[a,b,right,1,300],[b,a,150,-1,right-150]]){
    let e=Windhaven.linksFrom(from).find(e=>e.to===to);
    if(!e){
     e={id:from+'_to_'+to,from,to,x,y:574,rangeX:62,rangeY:20,arrival:{x:arrival,y:574,dir},kind:'ascent',label:maps[ids[to]].name};
     Windhaven.data.links.push(e);
    }
    e.ascent=true;
    if(from==='darkSanctum'&&to==='cave')e.bossGate=true;
   }
  }
  for(const id of chain)maps[ids[id]].fieldLinks=Windhaven.linksFrom(id);
 }
 return Object.freeze({install});
})();
