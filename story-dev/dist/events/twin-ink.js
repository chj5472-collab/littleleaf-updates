'use strict';
window.LeafTwinInk=(()=>{
 // Two halves of the same brass book clasp. The inset silhouette, floor
 // notches and check remain distinguishable without relying on hue.
 const ink=['#131526','#273450','#786045','#ba8446','#edbc67','#fff0ae','#fffbea','#147698','#30c3ef','#90f7ff','#fff','#af5626','#ff9c21','#ffde4d','#497867','#94f1bc'];
 const book=[
 '          00500          ',
 '   0000000534350000000   ',
 '  055666650303056666550  ',
 '  066655665030566556660  ',
 ' 00588865564346555ccd500 ',
 ' 03699966554545566ddd630 ',
 ' 03666654654545645666630 ',
 ' 03634466554545566443630 ',
 ' 03666665454545456666630 ',
 ' 03644466554545566444630 ',
 ' 03666666554545566666630 ',
 ' 0355577755434555bb55530 ',
 ' 0433389873303373bdb3340 ',
 '  000089800454000bdb000  ',
 '      08003454300b0      ',
 '       00334433000       ',
 '         034430          ',
 '         035430          ',
 '         034430          ',
 '        00344300         ',
 '       0345544430        ',
 '      044333333440       ',
 '      000000000000       '
 ];
 const moon=[
 '        00        ',
 '      007700      ',
 '    0078990000    ',
 '   0789a9000100   ',
 '  0789a901119110  ',
 ' 0789aa01119a9110 ',
 '0799aa90111191110 ',
 '0789aa901111111170',
 '0789aaa9011111a970',
 '07899aaa9000099870',
 ' 07899aaaaaaa9870 ',
 '  07889999999870  ',
 '   007888888770   ',
 '     00777700     ',
 '       0000       '
 ];
 const sun=[
 '        00        ',
 '   00  0dd0  00   ',
 '   0d00bccb00d0   ',
 '   0cbcd55dcbc0   ',
 '    bcd5665dcb    ',
 '  0bc56666665cb0  ',
 '00bccd566665dccb00',
 '0ddcbdd5665ddbcdd0',
 ' 00bbccddddccbb00 ',
 '   0cbbccccbbc0   ',
 '   0d00bccb00d0   ',
 '   00  0cc0  00   ',
 '        dd        ',
 '        00        '
 ];
 const check=['        00','       0a0','      0af0',' 00  0af0 ','0a000af0  ','0fa0af0   ',' 0faf0    ','  0f0     ','   0      '];
 const tones=[
  {edge:ink[14],body:ink[15],light:'#efffee',dark:'#0d2726',sprite:book},
  {edge:ink[7],body:ink[8],light:'#bdffff',dark:'#0a1c36',sprite:moon},
  {edge:ink[11],body:ink[13],light:'#fff1ad',dark:'#321923',sprite:sun}
 ];
 function bar(g,x,y,w,h,c){
  g.fillStyle=c;g.fillRect(x,y,w,h);
 }
 function pixelArt(rows){
  // Precompute runs, never retain actors, map state or equipment frames.
  const runs=[],width=Math.max(...rows.map(r=>r.length));
  rows.forEach((row,y)=>{
   for(let x=0;x<row.length;){
    let right=x+1;while(row[right]===row[x])right++;
    if(row[x]!==' ')runs.push([x*2-width,y*2,(right-x)*2,ink[parseInt(row[x],16)]]);
    x=right;
   }
  });
  return (g,x,y)=>{for(const r of runs)bar(g,x+r[0],y+r[1],r[2],2,r[3])};
 }
 const symbols=tones.map(t=>pixelArt(t.sprite)),tick=pixelArt(check);
 function star(g,x,y,c){
  bar(g,x-1,y-4,2,8,c);bar(g,x-4,y-1,8,2,c);bar(g,x-1,y-1,2,2,'white');
 }
 function base(g,k,a,strong,completed){
  // Set flush with the platform. Leave the centre free for the player's boots.
  bar(g,-29,-3,58,5,ink[0]);bar(g,-25,-5,50,3,a.edge);
  bar(g,-22,-5,44,2,strong||completed?a.light:a.body);
  bar(g,-16,-2,32,2,a.dark);
  for(const side of [-1,1]){
   const x=side*28;
   bar(g,x-5,-7,10,6,ink[0]);bar(g,x-3,-9,6,10,ink[0]);
   bar(g,x-3,-6,6,4,a.body);bar(g,x-1,-8,2,7,a.light);
   if(k===2)bar(g,x+side*8-1,-5,2,4,a.body);
   if(strong||completed)bar(g,x-6,-1,12,2,a.edge);
  }
 }
 function plaque(g,label,x,y,width,a,selected,completed){
  const l=x-width/2;
  bar(g,l+3,y-12,width-6,25,ink[0]);bar(g,l,y-9,width,19,ink[0]);
  bar(g,l+3,y-11,width-6,22,selected?a.light:a.edge);
  bar(g,l+1,y-8,width-2,16,selected?a.light:a.edge);
  bar(g,l+4,y-10,width-8,20,a.dark);bar(g,l+2,y-7,width-4,14,a.dark);
  if(completed)tick(g,l+13,y-9);
  g.fillStyle=selected?'#fff':a.light;
  g.fillText(label,x+(completed?9:0),y+1,width-14-(completed?18:0));
 }
 function seal(g,mark,k,t,stage,echo,left,right,marks){
  if(!mark||mark.x<left||mark.x>right)return;
  const x=Math.round(mark.x),y=Math.round(mark.y),a=tones[k],near=mark.near;
  const target=k?mark.target:stage==='ready',lit=k?mark.lit:stage==='done',active=near||target;
  const s=t*3.5+x*.019,wave=Math.round(Math.sin(s)*2),h=k?-42+wave:-47;
  const text=String(mark.label),width=2*Math.ceil(Math.min(115,g.measureText(text).width+16+(lit?18:0))/2);
  const overlap=v=>v&&Math.abs(x-v.x)<width/2+34&&v.y>y-79&&v.y<y+54;
  const covered=near||overlap(echo)||typeof p!=='undefined'&&overlap(p);
  // At a stacked pair the neighbour above can be only 108 units away.
  // Keep the caption within this row and slide it to the free side.
  let dx=0;
  if(covered){
   const extent=51+width,outer=k===1?-1:1;
   const crowded=d=>marks.some(m=>m!==mark&&Math.abs(y-m.y)<74&&(m.x-x)*d>0&&(m.x-x)*d<extent+28);
   const side=x-extent<left?1:x+extent>right?-1:crowded(outer)&&!crowded(-outer)?-outer:outer;
   dx=side*(47+width/2);
  }
  dx=Math.max(left+width/2+5-x,Math.min(right-width/2-5-x,dx));
  g.save();g.translate(x,y);
  base(g,k,a,active,lit);
  if(active){
   for(let i=0;i<6;i++){
    const u=(t*.64+i*.171)%1,px=(i%2?-1:1)*(23+Math.round(6*Math.sin(i*4+u*3))),py=-9-Math.floor(u*42);
    if(i===2||i===3)star(g,px,py,a.light);
    else bar(g,px,py,2,3,u<.5?a.body:a.light);
   }
  }
  if(!active&&!lit&&k)g.globalAlpha*=.81;
  symbols[k](g,0,h);
  if(lit&&k){star(g,-18,h+2,a.light);star(g,16,h+19,a.body)}
  if(target){
   const tip=-81+wave;
   for(let i=0;i<3;i++){
    bar(g,-8+i*2,tip+i*2,16-i*4,4,ink[0]);
    bar(g,-6+i*2,tip+i*2,12-i*4,2,i===0?a.light:a.body);
   }
  }
  if(covered&&Math.abs(dx)>width/2+26){
   const side=Math.sign(dx);
   for(let i=0;i<4;i++)bar(g,(29+i*5)*side,-11-i*5,3,3,a.light);
  }
  plaque(g,text,dx,covered?-37:-60,width,a,active,lit);
  g.restore();
 }
 // Second jobs use hero(), including the equipped weapon and actual jump
 // cells. LeafFieldPreview.sync(true) only provides pre-promotion clips.
 function replay(g,t,r){
  if(typeof hero!=='function'||typeof p==='undefined'||!p)return;
  const walk=!!r.walking&&!r.air,pose=StoryEvents.travelPose(r.distance||0,walk,t*1000);
  const before={x:p.x,y:p.y,dir:p.dir,vx:p.vx,vy:p.vy},clock=time;
  const land=adventurerLandingTime,hit=adventurerHitTime,flash=playerHitFlashUntil;
  const jump=jumpFX,still=weaponIdleTime,pad=shadowPad;
  const dir=r.dir<0?-1:1,unit=typeof fieldArtScale==='undefined' ? .85 : fieldArtScale.player;
  g.save();
  try{
   g.translate(Math.round(r.x),Math.round(r.y));
   g.scale(unit,unit);
   g.globalAlpha*=.66;
   g.filter='sepia(.93) saturate(2.6) hue-rotate(139deg) brightness(1.42)';
   // Sprite selectors read live movement globals even when no action was
   // passed. Restore every value synchronously, also on a missing asset.
   p.x=r.x;p.y=r.y;p.dir=dir;p.vx=walk?dir*260:0;
   p.vy=r.air?(typeof r.air==='number'?r.air:-90):0;
   jumpFX=adventurerLandingTime=adventurerHitTime=weaponIdleTime=0;
   playerHitFlashUntil=-Infinity;shadowPad=null;
   if(walk)time=(pose.cycle+.01)*.5;
   hero(g,0,0,.85,walk?pose.cycle*2*Math.PI+.001:0,null);
  }finally{
   Object.assign(p,before);time=clock;
   adventurerLandingTime=land;adventurerHitTime=hit;playerHitFlashUntil=flash;
   jumpFX=jump;weaponIdleTime=still;shadowPad=pad;
   g.restore();
  }
  for(let i=0;i<7;i++){
   const f=(t*.61+i*.148)%1;
   const x=Math.round(r.x+Math.sin(i*19+t)*24-(walk?f*45*dir:0)),y=Math.round(r.y-6-f*93);
   if(i===0||i===4)star(g,x,y,ink[9]);
   else bar(g,x,y,2,3,i%2?ink[9]:ink[8]);
  }
 }
 function draw(g,t,data){
  const left=StoryCamera.left(),right=left+(typeof W==='undefined'?1280:W);
  const {stage,start,blue,gold,echo}=data;
  g.save();
  try{
   g.imageSmoothingEnabled=false;
   g.textAlign='center';g.textBaseline='middle';
   g.font='bold 14px "Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",sans-serif';
   const marks=blue.concat(gold);
   seal(g,start,0,t,stage,echo,left,right,marks);
   for(const mark of blue)seal(g,mark,1,t,stage,echo,left,right,marks);
   for(const mark of gold)seal(g,mark,2,t,stage,echo,left,right,marks);
   if(echo&&echo.x>left-135&&echo.x<right+135)replay(g,t,echo);
  }finally{g.restore()}
 }
 return {draw};
})();
