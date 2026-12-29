'use strict';
// All tiles are in canvas coordinates. The two travellers keep their field
// sprites, gear, and walking frames. Only their foot anchors move on the grid.
window.LeafEscortArt=(()=>{
 const palettes=[
  ['#103237','#245258','#33746f','#609b80','#9bc090','#d7e6aa'],
  ['#30253b','#593d4c','#805251','#b47652','#deab68','#ffe4ac'],
  ['#272f44','#454665','#625d76','#917e84','#baac97','#fee2ae'],
  ['#241832','#3d3055','#564368','#8c6376','#ca9080','#ffe1a9'],
  ['#152843','#254464','#3d6787','#63849b','#98b8c2','#d7f5ed'],
  ['#102c36','#214b54','#31615b','#51866a','#95b573','#eceaa9']
 ];
 const ink='#0b1a26',gold='#ffd36b',light='#ffffd8',teal='#63ffe0';
 const rect=(g,color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)};
 function spark(g,x,y,size=2,color=light){
  rect(g,color,x-size,y-3*size,2*size,6*size);rect(g,color,x-3*size,y-size,6*size,2*size);
  rect(g,'#fff',x-size,y-size,2*size,2*size);
 }
 function gate(g,x,y,lit,t){
  const glow=lit?teal:gold;
  rect(g,ink,x-20,y-16,40,37);rect(g,ink,x-14,y-22,28,6);
  rect(g,glow,x-17,y-14,34,33);rect(g,glow,x-12,y-19,24,5);
  rect(g,lit?'#185244':'#763f21',x-11,y-10,22,28);
  rect(g,lit?'#185244':'#763f21',x-7,y-14,14,4);
  for(const j of [-1,1]){rect(g,light,x+j*14-2,y-8,4,17);rect(g,ink,x+j*14-4,y+10,8,3)}
  rect(g,ink,x-21,y+17,42,5);rect(g,glow,x-21,y+16,42,3);
  spark(g,x,y-4+Math.sin(t*4)*3,2,light);
 }
 function lamp(g,x,y,t){
  const h=y+Math.round(2*Math.sin(t*4));
  rect(g,ink,x-7,h-16,14,32);rect(g,ink,x-12,h-10,24,20);
  rect(g,'#df6c24',x-9,h-7,18,14);rect(g,gold,x-6,h-10,12,20);
  rect(g,light,x-4,h-7,6,11);rect(g,light,x-8,h-12,16,3);
  rect(g,'#a95721',x-8,h+11,16,3);spark(g,x+12,h-14,1);
 }
 function tile(g,p,x,y,v,seed,t,here,taken,unlocked){
  const key=Math.abs((seed*193+77)%31);
  if(v==='#'){
   rect(g,p[0],x-28,y-28,56,54);
   rect(g,p[1],x-17+key%9,y-12+key,16,3);
   rect(g,p[1],x+6,y-7+key,9,2);
   if(key%2===0)rect(g,p[2],x-6,y-15+key,9,2);
   return;
  }
  const ice=v==='~',base=ice?'#88dbed':p[3],top=ice?'#e2feff':p[4],dark=ice?'#3084ad':p[2];
  rect(g,ink,x-26,y-27,52,57);rect(g,dark,x-26,y-24,52,51);
  rect(g,base,x-26,y-24,52,44);rect(g,base,x-22,y-27,44,50);
  rect(g,top,x-22,y-27,44,4);rect(g,top,x-26,y-23,4,32);
  rect(g,dark,x+22,y-18,4,37);rect(g,p[1],x+key-17,y+23,3,4);
  if(ice){
   for(let i=0;i<6;i++)rect(g,top,x+6-4*i,y-13+4*i,7,4);
   for(let i=0;i<4;i++)rect(g,top,x+13-4*i,y-5+4*i,5,4);
  }else{
   rect(g,top,x-18+key,y-18+key%4,6,3);rect(g,dark,x+12-key,y+10-key%6,7,3);
   if(key%3===0){rect(g,dark,x+8,y-23,3,6);rect(g,dark,x+11,y-17,5,3)}
  }
  if(v==='G')gate(g,x,y,here,t);
  if(v==='o'&&!taken)lamp(g,x,y,t);
  if(v==='X'&&!unlocked){
   for(let j=-18;j<=18;j+=12){
    rect(g,ink,x+j-4,y-25,9,48);rect(g,'#c26a56',x+j-2,y-23,4,44);
   }
   rect(g,ink,x-24,y-8,48,14);rect(g,'#e29054',x-22,y-5,44,8);
   rect(g,ink,x-4,y-7,8,12);
  }
  if(here){rect(g,teal,x-22,y+19,44,4);rect(g,light,x-8,y+19,16,4)}
 }
 const at=(side,i)=>[70+472*side+i%7*58,85+Math.floor(i/7)*58];
 function child(g,x,y,dir,t,distance,scale){
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(scale,scale);g.globalAlpha*=.9;
  const ready=window.LeafGateCast?.draw(g,'barley_lucy',0,0,t,dir,distance?'walk':'idle',distance);
  g.restore();
  if(!ready)lamp(g,x,y-25,t);
  for(let j=0;j<3;j++){
   const a=(t*.54+j/3)%1;
   spark(g,x+(j===0?-1:1)*(15+6*Math.sin(a*4+j)),y-7-a*90*scale,j===1?2:1,teal);
  }
 }
 function draw(g,c,pair,s,env,reverse){
  const p=palettes[c],t=env.time;
  g.save();g.imageSmoothingEnabled=false;
  for(let side=0;side<2;side++){
   const cx=244+side*472,row=pair[side],i=side?s.b:s.a,lit=s.items&(1<<side),locked=s.items&(2>>side);
   rect(g,ink,cx-212,13,424,349);rect(g,p[4],cx-209,16,418,343);rect(g,ink,cx-206,19,412,337);
   rect(g,p[1],cx-203,22,406,31);
   env.label(side?(reverse?'기록 속 아이   ·   좌우 반대':'기록 속 아이'):'나',cx,38,side?'#aaffea':'#fff0be',18);
   if(row.includes('o'))env.label(lit?'점등':'등불',cx+167,38,lit?gold:'#d6e2dc',14);
   for(let n=0;n<35;n++)tile(g,p,...at(side,n),row[n],n+c*3+side,t,n===i,lit,locked);
   const old=(side?env.prev?.b:env.prev?.a)??i;
   const [x,y]=at(side,i),[u,v]=at(side,old);
   const f=Math.min(1,env.elapsed/(Math.abs(x-u)+Math.abs(y-v)>58?.24:.15));
   const dx=u+(x-u)*f,dy=v+(y-v)*f+16,dir=u===x?(side?-1:1):Math.sign(x-u);
   const dist=f<1&&i!==old?Math.round(f*(Math.abs(x-u)+Math.abs(y-v)))+1:0;
   rect(g,'#14202c99',dx-17,dy-4,34,6);rect(g,'#14202c99',dx-11,dy-6,22,2);
   if(side)child(g,dx,dy,dir,t,dist,.46);
   else env.actor(g,dx,dy,dir,dist,.45);
   if(row[i]==='G')spark(g,dx+17,dy-45,2,teal);
  }
  for(let j=0;j<3;j++)spark(g,480,158+j*31,Math.floor(t*3)%3===j?3:1,j===1?gold:light);
  g.restore();
 }
 function click(x,y,s,reverse){
  const side=+(x>=480),[u,v]=at(side,side?s.b:s.a);
  if(Math.abs(x-244-side*472)>203||y<56||y>346)return;
  const dx=(x-u)*(side&&reverse?-1:1),dy=y-v;
  if(Math.max(Math.abs(dx),Math.abs(dy))<28)return;
  return Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';
 }
 function badge(g,c){
  const p=palettes[c];rect(g,ink,0,0,104,104);rect(g,p[4],4,4,96,96);rect(g,p[0],7,7,90,90);
  gate(g,32,44,false,0);gate(g,72,63,true,0);spark(g,72,24,3);spark(g,32,80,2,teal);
 }
 function signal(g,x,y,t,dir){
  rect(g,ink,x-40,y-3,80,6);rect(g,teal,x-32,y-4,64,3);
  child(g,x,y,dir,t,0,.84);
 }
 return Object.freeze({draw,click,badge,signal});
})();
