'use strict';
// Front portraits only. Coordinates are relative to the spine, in a 360-high pose.
window.LeafFrontView=(()=>{
 const pages=['f8a2','3856','9c61','5ca8'],cols=[6,6,4,5],cache=new Map();
 const slots=['hat','shirt','pants','gloves','boots','cape'];
 const keys=['weapon','hat','shirt','pants','gloves','boots','cape'];
 const jobs=['warrior','archer','mage','fighter'];
 // Head centre, chin, crown width, shoulder span, wrist span, ankle span.
 const forms={
  adventurer:[[0,113,126,134,118,76],[1,106,124,126,118,76]],
  warrior:[[0,117,119,118,116,68],[7,99,116,105,116,66]],
  mage:[[0,118,119,128,116,63],[6,94,116,118,117,58]],
  archer:[[0,109,112,114,112,76],[5,103,113,106,110,70]],
  fighter:[[0,121,119,124,119,84],[4,105,116,115,114,80]]
 };
 const sources={adventurer:['front','adventurer/portrait'],warrior:['unarmed','warrior'],mage:['unequipped-front','mage'],archer:['shortbow','archer'],fighter:['front','fighter']};
 function page(n){
  if(!cache.has(n)){
   const img=new Image();img.src='gear/front/'+pages[n]+'.webp';
   cache.set(n,img.decode().then(()=>img).catch(e=>{cache.delete(n);throw e}));
  }
  return cache.get(n);
 }
 function starter(mask){
  const pieces={};
  keys.forEach((slot,i)=>{if(mask&(1<<i))pieces[slot]={slot,starter:true,stage:mask&(1<<(14+i))?2:mask&(1<<(7+i))?1:0}});
  return pieces;
 }
 function part(it){
  if(!it)return;
  const c=slots.indexOf(it.slot);
  if(c<0)return;
  if(it.starter)return [1,it.stage*6+c];
  if(it.warriorBasic)return [0,it.tier*6+c];
  if(it.set==='lion')return [1,18+c];
  if(it.set==='rage')return [2,24+[0,1,-1,2][c]];
  if(it.set==='rabbit'||it.set==='vampire')return [1,24+c];
 }
 function armament(weapon,kit){
  if(weapon?.starter)return [[3,20],[3,21],[2,27]][weapon.stage];
  if(weapon?.warriorBasic||weapon?.set==='lion'){
   const row=weapon.set==='lion'?5:weapon.tier;
   const index=row*4+['greatsword','dualBlades','swordShield'].indexOf(kit);
   return [2,index===6?5:index===13?12:index];
  }
  const n={greatsword:1,dualBlades:2,swordShield:4,shortbow:6,longbow:7,crossbow:8,staff:11,spellbook:12,distanceStaff:13,orb:14,handWrap:16,leatherFist:17,ironFist:18}[kit];
  if(n)return [3,n];
 }
 async function draw(job,sex,gear,equip,signal,tool){
  const woman=sex==='female',j=jobs.indexOf(job);
  const [cx,chin,head,shoulders,wrists,ankles]=forms[job][+woman];
  // Field hooks may return a dressed canvas. Always compose from the raw portrait cache.
  const [suffix,dir]=sources[job],id=sex+"-"+suffix,path="assets/"+dir+"/"+id+".webp";
  const raw=typeof frontArt==="undefined"?null:frontArt;
  const layer=raw?.get(path)??portraitLayer(id,dir);
  const body=raw?.get(path)??layer;
  const kit=gear.weapon?.kit||equip?.weapon;
  const weapon=armament(gear.weapon,kit);
  const [hat,shirt,pants,glove,boot,cape]=slots.map(k=>part(gear[k]));
  const uniform=equip?.armor&&j>=0?[3,j*5]:null;
  const used=new Set([hat,shirt,pants,glove,boot,cape,weapon,uniform].filter(Boolean).map(a=>a[0]));
  used.add(1);used.add(3); // Fists and base layers
  const images=[];
  await Promise.all([body.decode(),...Array.from(used,async n=>{images[n]=await page(n)})]);
  if(signal?.aborted)return;
  const surface=document.createElement('canvas');
  surface.width=800;surface.height=960;
  const g=surface.getContext('2d');g.scale(2,2);g.translate(200,112);
  g.imageSmoothingQuality='high';
  const bw=360*body.naturalWidth/body.naturalHeight;
  function original(path){
   g.save();g.clip(new Path2D(path));g.drawImage(body,-bw/2-cx,0,bw,360);g.restore();
  }
  function tile([n,i],x,y,w,h){
   g.drawImage(images[n],i%cols[n]*148+2,Math.floor(i/cols[n])*172+2,144,168,x-w/2,y,w,h);
  }
  function pair(fn){for(const k of [-1,1]){g.save();g.scale(k,1);fn(k);g.restore()}}
  function limb(x,y,u,v,w,color){
   g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
   g.strokeStyle='#3b2021';g.lineWidth=w+4;g.stroke();const fill=g.createLinearGradient(x-w*.45,y,x+w*.55,y);
   [color,'#fff3ce',color,'#492926'].forEach((v,i)=>fill.addColorStop([0,.22,.56,1][i],v));
   g.strokeStyle=color;g.lineWidth=w;g.stroke();g.globalAlpha=.36;g.strokeStyle=fill;g.stroke();g.globalAlpha=1;
  }
  const robe=job==='mage',fighter=job==='fighter',archer=job==='archer';
  const hip=woman?197:207,hand=woman?222:230;
  if(cape)tile(cape,0,chin+2,200,310-chin);
  if(archer&&kit)tile([3,9],-64,79,37,133);
  // Preserve long hair behind the collar without borrowing the baked weapon.
  if(woman)original(archer?'M-91 66H65L62 103L56 131L47 147L23 101H-23L-45 147L-76 157L-91 132Z':
    'M-109 66H109V160L70 182L46 148L23 101H-23L-45 148L-73 182L-109 160Z');
  const trousers=pants||(fighter&&uniform?[3,19]:null);
  if(trousers){
   pair(()=>limb(ankles*.41,hip+18,ankles/2,fighter&&!boot?305:318,31,'#4f3229'));
   tile(trousers,0,hip-16,ankles+46,130);
  }else if(robe||archer){
   pair(()=>limb(ankles*.45,hip+5,ankles/2,321,35,robe?'#472342':'#553321'));
   tile([3,23],0,hip-19,ankles+37,86);
  }else original('M-46 '+(hip-10)+'H46L54 269L58 324H-58L-54 269Z');
  if(!boot){
   if(robe||archer)pair(()=>tile([3,24],ankles/2,292,46,68));
   else original('M-69 301H69V360H-69Z');
  }else pair(()=>{
   const low=boot[0]===1&&boot[1]===16;
   tile(boot,ankles/2,low?293:281,52,low?67:79);
  });
  const cloth=shirt||uniform;
  pair(()=>{
   limb(shoulders*.33,chin+28,wrists/2,hand-4,21,'#ebaa77');
   const vest=cloth?.[0]===0&&cloth[1]===1;
   if(!cloth||vest||(uniform&&!robe)||(cloth[0]===0&&cloth[1]===7)){
    limb(shoulders*.34,chin+28,wrists*.445,hand-47,23,vest?'#79432b':'#856043');
    g.save();g.translate(wrists*.445,hand-47);g.rotate(-.17);
    tile([1,9],0,-14,30,39);g.restore();
   }
  });
  if(cloth){
   const short=cloth[0]===0&&cloth[1]===1;
   const w=short?shoulders*.75:shoulders+5;
   tile(cloth,0,chin-4,w,hip-chin+30+(robe&&uniform?24:0));
  }else{
   original('M-30 '+(chin-6)+'H30L60 159L48 197L43 '+(hip+24)+'H-44L-49 187L-60 146Z');
  }
  // Connect the jaw to the interior of the collar.
  g.fillStyle='#a55b3c';
  g.fill(new Path2D('M-10 '+(chin-5)+'h20l-2 10-8 5-8-5Z'));
  // The hands overlap the grip. Fighter weapons replace the outer glove.
  const fist=fighter&&weapon&&!gear.weapon?.starter;
  if(tool)tool(g,-wrists/2,hand,2.55,1);
  pair(side=>{
   g.translate(wrists/2,hand);
   if(!tool&&weapon&&!fist&&(side===-1||kit==='dualBlades')){
    g.save();
    if(archer&&!gear.weapon?.starter){
     if(kit==='crossbow'){g.rotate(-.4);tile(weapon,0,-36,114,132)}
     else{const h=kit==='longbow'?215:157;g.scale(-1,1);g.rotate(.18);tile(weapon,21,-h/2,61,h)}
    }else if(robe&&!gear.weapon?.starter){
     if(kit==='spellbook')tile(weapon,6,-49,62,78);
     else if(kit==='orb')tile(weapon,5,-76,65,72);
     else{
      g.rotate(-.08);
      if(kit==='staff'){
       const crystal=g.createLinearGradient(-13,-100,14,-91);
       ['#0c507e','#44d8ff','#0a86cb'].forEach((v,i)=>crystal.addColorStop(i/2,v));
       g.fillStyle=crystal;g.fill(new Path2D('M-4 -122L13 -103L13 -84L-3 -68L-17 -84L-17 -105Z'));
      }
      tile(weapon,0,-124,kit==='staff'?60:73,243);
     }
    }else{
     g.rotate(-.51);
     const big=kit==='greatsword',h=big?152:gear.weapon?.starter?93:125;
     const curved=weapon[0]===2&&[4,5].includes(weapon[1]);
     if(curved)g.scale(-1,1);
     tile(weapon,curved?(big?-10:-5):0,-h*.17,big?72:weapon[0]===2&&weapon[1]===9?62:47,h);
    }
    g.restore();
   }
   if(fist)tile(weapon,0,-34,42,51);
   else if(glove)tile(glove,0,-32,36,47);
   else tile([3,22],0,-19,29,35);
   if(side===1&&kit==='swordShield'){
    const shield=weapon[0]===2?[2,Math.floor(weapon[1]/4)*4+3]:[3,3];
    tile(shield,4,-44,92,shield[1]===3?94:111);
   }
  });
  const brow=chin-57;
  const top=hat?Math.max(13,chin-91):0;
  // Keep the fringe below the opening, tapering only the tucked hair.
  g.save();
  if(hat){
   const r=head*.32;
   g.translate(0,brow);
   g.clip(new Path2D('M-'+r+' -42H'+r+'V-10Q43 0 67 12L79 32V150H-79V32L-67 12Q-43 0 -'+r+' -10Z'));
   g.translate(0,-brow);
  }
  const left=archer||fighter?-43:-80;
  original('M-79 '+top+'H79V'+(chin-38)+'L51 '+(chin-24)+'L28 '+(chin-9)+'L8 '+(chin+5)+'H-9L-34 '+(chin-10)+'L'+left+' '+(chin-31)+'L-69 '+(chin-51)+'Z');
  g.restore();
  if(hat){
   // Each opening has its own brow line. Exclude ears, horns and plumes from band width.
   const n=hat[0]===0?gear.hat.tier:hat[0]===2?10:5+Math.floor(hat[1]/6);
   const [width,height,band,dx]=[
    [1.15,109,.51,0],[1.19,130,.46,0],[1.49,132,.62,0],[1.52,152,.45,0],[1.46,154,.50,11],
    [1.65,100,.63,0],[1.52,93,.87,0],[1.25,106,.71,0],[1.27,133,.68,0],[1.25,154,.65,0],[1.55,145,.59,0]
   ][n];
   // Size the fitted part of each crown, keeping the opening and its
   // clipping path together at the brow. Hair outside the temples is loose.
   const fit=[.84,.81,.84,.84,.84,.82,.83,.82,.83,.87,.81][n];
   const scale=fit*(woman ? .96 : 1);
   const w=head*width;
   g.save();g.translate(0,brow);g.scale(scale,scale);
   if(n===1){
    g.clip(new Path2D('M-105 -116H105V8L40 2L0 8L-33 1L-42 57L-70 55L-80 0H-105Z'));
   }
   if(n===3)g.clip(new Path2D('M-110 -100H110V16Q0 -14 -110 16Z'));
   if(n===4)g.clip(new Path2D('M-110 -135H110V28L43 36L37 3Q0 -2 -37 3L-43 36L-110 28Z'));
   if(n===2||n===10){
    const side=head*.34;
    g.clip(new Path2D('M-130 -170H130V45H'+side+'V1L12 -2L0 9L-12 -2H-'+side+'V45H-130Z'));
   }
   tile(hat,dx,-height*band,w,height);g.restore();
  }
  return {surface,x:400,y:944,height:720};
 }
 return Object.freeze({draw,starter,part,armament});
})();
