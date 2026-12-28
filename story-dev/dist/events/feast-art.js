'use strict';
// All character animation is composited at sprite resolution. The small limb cells
// below use the original sleeves, cuffs, knuckles and boots, with nearest sampling.
window.LeafFeastArt=(()=>{
 const C=x=>Math.min(1,Math.max(0,x)),E=x=>C(x)**2*(3-2*C(x)),R=Math.round;
 function make(sex){
  const art={},pending=[],clips=new Map();
  const paths={rear:'ascent/climb',hero:'feast/'+sex,props:'feast/props',kyle:'kyle-act/kyle',elina:'npcs/elina',flowers:'motions/flowers',home:'village-panorama',guests:'harvest-props/scene'};
  for(const n of ['festival','evening','boriyeoul','oak','farm'])paths[n]='harvest/'+n;
  for(const n of ['bruno','emil','howard','marta','lucy','theo','rosie','betty'])paths[n]='gate-cast/barley_'+n;
  for(const [name,path] of Object.entries(paths)){
   const im=art[name]=new Image();im.src='assets/story/'+path+'.webp';
   pending.push(im.decode().catch(()=>false));
  }
  const ready=Promise.all(pending);
  function prop(g,i,x,y,w,h=w){
   const im=art.props;if(!im.naturalWidth)return;
   g.drawImage(im,i%3*352+3,Math.floor(i/3)*352+3,346,346,R(x-w/2),R(y-h),w,h);
  }
  function cell(g,id,n=0,row=0){
   const im=art[id];if(!im?.naturalWidth)return;
   if(id==='hero')g.drawImage(im,n*192,row*166,192,166,-92,-145,192,166);
   else if(id==='kyle')g.drawImage(im,n%8*160,Math.floor(n/8)*160,160,160,-80,-148,160,160);
   else if(id==='elina'){g.scale(-1,1);g.drawImage(im,-26,-128,52,128)}
   else if(id==='guests')g.drawImage(im,n%5*128,Math.floor(n/5)*144,128,144,-64,-136,128,144);
   else g.drawImage(im,n%7*128,Math.floor(n/7)*152,128,152,-64,-144,128,152);
  }
  // Local shoulder, elbow, wrist and half-width, followed by palette for the
  // waistcoat that becomes visible beneath the raised arm.
  const rig={
   bruno:[-8,-78,-8,-60,-4,-41,9,'#232236','#494657','#746c70'],
   emil:[-4,-76,-4,-61,-2,-43,7,'#593127','#b07638','#ecbd74'],
   howard:[-6,-76,-5,-58,-3,-42,8,'#38251c','#67512a','#937444'],
   kyle:[-12,-78,-14,-61,-14,-43,8,'#181721','#393548','#594b45'],
   hero:[-6,-68,-7,-54,-10,-40,6,'#3e2a1e','#675329','#92824c']
  };
  function food(g,id,x,y){
   g.save();g.translate(R(x),R(y));
   const dot=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
   if(id==='cup'){
    dot('#341722',-7,-17,15,18);dot('#bf6929',-5,-15,11,14);dot('#f8ba50',-4,-14,3,11);
    for(const y of [-16,-4]){dot('#6d4b39',-7,y,15,4);dot('#ffe094',-7,y,14,2)}
    dot('#fff5bd',-5,-19,10,3);dot('#fff5bd',2,-18,3,6)
   }else if(id==='stick'){
    dot('#412024',-2,-33,4,42);dot('#e3b372',-1,-33,2,40);
    for(let i=0;i<3;i++){const y=-30+i*8;dot('#3d1620',-6,y,13,9);dot('#a23d21',-5,y+1,11,6);dot('#f59036',-4,y+1,8,3);dot('#ffda86',-4,y+1,4,1)}
   }else{
    for(let i=0;i<(id==='stack'?4:1);i++){
     const y=-9-i*10,x=(i%2)*4-2;
     dot('#492021',x-13,y,26,8);dot('#43201c',x-10,y-3,20,14);dot('#bd5622',x-11,y+1,22,6);dot('#ed9437',x-9,y-2,18,7);
     for(let j=-7;j<9;j+=6){dot('#ffe994',x+j,y-2,4,2);dot('#fff7b0',x+j-1,y,3,2);dot('#8c3b21',x+j+3,y,2,2)}
    }
   }g.restore()
  }
  function joint(g,im,x,y,ex,ey,w,dx,dy,tx,ty){
   const h=Math.hypot(ex-x,ey-y),len=Math.hypot(tx-dx,ty-dy);
   g.save();g.translate(R(dx),R(dy));g.rotate(Math.atan2(ty-dy,tx-dx)-Math.atan2(ey-y,ex-x));
   g.drawImage(im,90+x-w,146+y-4,w*2,R(h)+8,-w,-4,w*2,R(len)+8);g.restore()
  }
  function pose(id,action,n){
   const key=id+action+n;
   if(clips.has(key))return clips.get(key);
   const create=()=>{const c=document.createElement('canvas');c.width=180;c.height=158;return c};
   const raw=create(),a=raw.getContext('2d');a.translate(90,146);a.imageSmoothingEnabled=false;
   cell(a,id,id==='kyle'?12:id==='hero'?0:3);
   const out=create(),g=out.getContext('2d');g.imageSmoothingEnabled=false;g.translate(90,146);
   const [x,y,ex,ey,hx,hy,w,b,d,l]=rig[id],t=n/24;
   const wrestle=action==='wrestle',sit=action==='sitEmpty'||action==='sit'||action==='eat';
   const lift=action==='toast'?t:action==='clap'?1:action==='salute'?t:1;
   const lean=wrestle?R((t-.5)*12):0;
   const at=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
   if(sit){
    // Seated trousers, bent at hip and knee. Boots come from the standing cell.
    for(let j=0;j<2;j++){
     const u=j*11-7;
     at('#291a20',u-6,-35,31,13);at('#291a20',u+14,-34,13,29);
     at('#684032',u-4,-34,27,10);at('#8c5740',u-3,-34,25,4);
     at('#784932',u+15,-32,10,21);at('#ad7053',u+21,-31,4,12);
     g.drawImage(raw,78,124,15,22,u+13,-21,15,21);
     for(let k=0;k<4;k++){
      at('#45242a',u+11-k*2,-30+k*2,6,1);at('#90523f',u+13-k*2,-31+k*2,4,1)
     }
    }
    g.translate(0,8);g.drawImage(raw,0,0,180,111,-90,-146,180,111)
   }else{
    g.drawImage(raw,0,108,180,38,-90,-38,180,38);
    g.translate(0,-38);g.rotate(lean*.013);g.translate(0,38);
    g.drawImage(raw,0,0,180,109,-90,-146,180,109)
   }
   // Restore the tunic and belt under the near arm, pixel by pixel.
   const belt=id==='hero'?-53:id==='bruno'?-54:-58;
   for(let j=y+6;j<=hy+5;j++){
    const left=x-w+R(1.8*Math.cos((j-y)*.23)),right=hx+w+1;
    g.clearRect(x-w-(id==='hero'?7:3),j,(id==='hero'?7:3)+w+hx-x+w+1,1);
    at(b,left,j,right-left,1);
    if(j===hy+5)continue;
    const pleat=Math.floor((hy-j)/5)%3;
    at(d,left+2,j,right-left-2,1);
    at(l,left+4+pleat,j,2+(j%4===0?1:0),1);
    if((j+2)%9===0)at(b,left+6,j,5,1);
    if(j>=belt&&j<=belt+5){
     at('#2c191b',left,j,right-left,1);
     if(j>belt&&j<belt+5)at(j===belt+1?'#bc7840':'#59321f',left+1,j,right-left-1,1)
    }
   }
   at('#db9a50',hx+w-4,belt,5,5);at('#553322',hx+w-3,belt+1,3,3);at('#f9cd8b',hx+w-4,belt,4,1);
   let e=[x+9,y+16],h=[x+26,y+10];
   if(action==='hand'){e=[x+14+t*5,y+16];h=[x+33+t*20,y+20+5*t]}
   else if(wrestle){
    const swing=(id==='kyle'?1-t:t)-.5;
    const ax=38+R((t-.5)*32),ay=-79+R(101*swing*swing),rot=-lean*.013;
    e=[18+lean,-52];h=[ax*Math.cos(rot)-(ay+38)*Math.sin(rot),-38+ax*Math.sin(rot)+(ay+38)*Math.cos(rot)];
   }else if(action==='clap'){
    e=[x+11,y+13];h=[x+27+9*t,y-2+7*t];
    joint(g,raw,ex,ey,hx,hy,w-1,12,y+15,x+28+18*t,y-2+6*t);
   }else if(action==='eat'||action==='bite'){
    e=[x+11+t*3,y+14-4*t];h=[x+28-5*t,y+8-12*t]
   }else if(action==='salute'||action==='toast'){
    e=[x+12+5*lift,y+14-18*lift];h=[x+27+4*lift,y+11-34*lift]
   }
   joint(g,raw,x,y,ex,ey,w+1,x,y,...e);
   joint(g,raw,ex,ey,hx,hy,w-1,...e,...h);
   if(action==='toast')food(g,'cup',...h);
   if(['plate','bite','stack','stick','eat','sit'].includes(action))food(g,action==='stack'?'stack':action==='plate'||action==='bite'?'bread':'stick',h[0]+3,h[1]-4);
   if(action==='salute'){
    g.save();g.translate(...h);g.rotate(.9-.98*t);prop(g,4,0,13,63);g.restore()
   }
   g.drawImage(raw,90+hx-w+1,146+hy-6,2*w-2,12,R(h[0])-w+1,R(h[1])-6,2*w-2,12);
   if(clips.size>150){const oldest=clips.keys().next().value;clips.get(oldest).width=1;clips.delete(oldest)}
   clips.set(key,out);return out
  }
  // Replace each child's small field prop. Preserve the hair, eyes, cape and
  // fingers from the actual NPC frame. Hands pivot at the child's own elbow.
  function playSword(g,id,n,angle){
   const theo=id==='theo',im=art[id],x=n*128;
   g.save();g.beginPath();
   g.rect(-64,-144,76,144);g.rect(12,-144,52,theo?74:87);g.rect(12,-34,52,34);
   g.clip();cell(g,id,n);g.restore();
   const v=(angle-.45)*.67;
   g.translate(theo?9:6,theo?-41:-40);
   g.rotate(v);
   g.drawImage(im,x+(theo?73:68),theo?98:101,13,7,0,-3,13,7);
   g.translate(10,0);g.rotate(angle-v);prop(g,4,0,9,45);
   g.rotate(-angle);g.drawImage(im,x+(theo?75:72),theo?98:100,6,7,-4,-3,6,7)
  }
  function actor(g,id,x,y,dir,time,act='',v=0){
   if(!art[id]?.naturalWidth)return;
   g.save();g.translate(R(x),R(y));g.scale(dir,1);g.imageSmoothingEnabled=false;
   const child=id==='lucy'||id==='theo',cycle=Math.floor(time*12),stride=Math.abs(v);
   if(rig[id]&&['hand','wrestle','sitEmpty','sit','eat','plate','stack','stick','clap','salute','bite','toast'].includes(act)){
    g.drawImage(pose(id,act,['plate','stack','stick','sit','sitEmpty'].includes(act)?0:R(C(v)*24)),-90,-146)
   }else if(id==='hero'){
    const motion=StoryEvents.travelPose(stride,act==='walk',time*1000);
    if(act==='back'&&art.rear.naturalWidth){
     const sx=sex==='female'?320:0;
     for(const d of [-1,1]){
      g.save();g.scale(d,1);
      g.drawImage(art.rear,sx+39,86,20,56,2,-52,20,56);
      g.translate(10,-77);g.rotate(1.2);g.drawImage(art.rear,sx+46,50,23,19,-3,-8,26,17);g.restore()
     }
     g.drawImage(art.rear,sx+20,20,40,72,-20,-116,40,72);
    }else if(act==='swing'||act==='fall'){
     const k=act==='swing'?[0,1,2,2,3,3,4,5,6][Math.floor(v*8)]:Math.min(3,Math.floor(v*4));
     if(act==='fall'){
      const f=E((v-.16)/.8);g.translate(36*f,-18*f);g.rotate(-1.43*f)
     }
     if(act==='swing')cell(g,id,k,2);else cell(g,id,v<.6?1:0,v<.6?6:0);
     if(act==='swing'){
      const [u,j,r]=[[-10,-42,1.2],[-11,-54,.5],[-18,-78,-.8],[24,-64,.25],[27,-42,1.1],[14,-37,1.93],[-5,-45,1.56]][k];
      g.translate(u,j);g.rotate(r);prop(g,4,0,14,68)
     }
    }else cell(g,id,motion.index,act==='walk'?1:0);
   }else if(id==='kyle'){
    cell(g,id,act==='run'?16+Math.floor(stride/19)%8:act==='rest'?24+[0,1,2,3,3,2,1,0][Math.floor(time*3)%8]:act==='rise'?28+Math.min(3,Math.floor(v*4)):12+Math.floor(time*2)%4)
   }else if(id==='elina'){
    if(act==='walk'&&art.flowers.naturalWidth){g.drawImage(art.flowers,Math.floor(stride/6.5)%12*256,0,256,256,-72,-135,144,144)}
    else cell(g,id)
   }else if(id==='guests')cell(g,id,v);
   else{
    const n=act==='walk'?6+Math.floor(stride*8/(child?58:88))%8:(act==='front'?0:3)+(cycle%49===0?2:Math.floor(time*2)%2);
    if(act==='sword')playSword(g,id,n,v);else cell(g,id,n);
    if(act==='loaf')food(g,'bread',23,-42);

   }
   g.restore()
  }
  return {art,actor,prop,food,ready,clear(){clips.clear()}}
 }
 return {make}
})();
