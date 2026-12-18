'use strict';
// Pixel scenery for the workshop. Draw once per open window, no running game-loop effects.
window.LeafForgeArt=(()=>{
 function canvas(w,h,cls){
  const c=document.createElement('canvas');
  c.className=cls;c.width=w;c.height=h;c.setAttribute('aria-hidden','true');
  return c;
 }
 function painter(c){
  const g=c.getContext('2d');
  function box(x,y,w,h,ink){g.fillStyle=ink;g.fillRect(x,y,w,h)}
  function shape(x,y,lines,colors){
   lines.forEach((line,j)=>{
    for(let i=0;i<line.length;i++)if(colors[line[i]])box(x+i,y+j,1,1,colors[line[i]]);
   });
  }
  function glow(x,y,r,ink){
   const light=g.createRadialGradient(x,y,0,x,y,r);
   light.addColorStop(0,ink);light.addColorStop(1,'#ff760000');
   box(x-r,y-r,r*2,r*2,light);
  }
  return {box,shape,glow};
 }
 function hearth(){
  const c=canvas(192,72,'lf-hearth'),{box,shape,glow}=painter(c);
  const dark='#28141b',gold='#e5a445',shine='#ffe59b';
  box(0,0,192,72,dark);
  for(let j=0;j<9;j++)for(let i=-1;i<11;i++){
   const x=i*18+(j%2)*9,y=j*8;
   box(x+1,y,17,7,['#41232a','#573031','#49242c','#39202a'][(7+3*i+5*j)%4]);
   box(x+2,y,15,1,'#804236');box(x+1,y+6,16,1,'#321925');
  }
  for(const x of [5,41,144,180]){
   box(x-2,0,11,72,dark);box(x,0,7,72,'#67342a');box(x+1,0,2,72,'#984b2c');
   for(const y of [4,46,62]){
    box(x-2,y,11,5,dark);box(x-2,y+1,11,2,'#986033');box(x+2,y+1,2,2,gold);
   }
  }
  for(let y=0;y<70;y++){
   const w=Math.round(Math.sqrt(54**2-Math.max(0,50-y)**2));
   box(96-w,y,w*2,1,'#30151d');
   for(const s of [-1,1]){
    const x=s<0?96-w:96+w-9;
    box(x,y,9,1,y%9?'#78432f':dark);
    box(x+(s<0?7:0),y,2,1,'#d78236');
   }
  }
  glow(96,42,66,'#f65a19dc');glow(96,42,37,'#ffbf3d');
  for(let i=0;i<65;i++){
   const x=54+(i*61)%84,y=5+(i*19+i*i*3)%41;
   box(x,y,1,i%3===0?2:1,i%4?'#ffc651':'#fff3ab');
  }
  const palette={x:dark,a:'#814126',b:'#f3992e',c:'#ffda51',d:'#fff6b1',g:gold};
  for(const x of [26,165]){
   box(x-1,0,2,18,dark);for(let y=1;y<18;y+=4)box(x-1,y,2,2,gold);
   glow(x,28,25,'#ff8022cc');
   shape(x-6,16,[
    '.....xxx.....','....xgggx....','...xabbbbax..','..xagggggax..',
    '.xxxxxxxxxxx.','xgggggggggggx','xxxxxxxxxxxxx','.xacccccccax.','.xabcdcdcbax.',
    '.xabdddddbax.','.xacdddddcax.','.xacdddddcax.','.xabddcddbax.','.xxbcccccbxx.',
    'xgggggggggggx','xxxxxxxxxxxxx','..xaaaaaaax..','....xgggx....','.....xxx.....'
   ],palette);
  }
  for(let i=0;i<3;i++){
   box(0,59+i*5,192,5,'#35181b');box(0,60+i*5,192,4,i%2?'#924226':'#72301e');box(0,60+i*5,192,1,'#bd6830');
  }
  // Stepped iron horn, polished face and brass leaf inlay.
  for(let j=0;j<16;j++){
   const half=[28,27,25,22,19,15,13,12,12,12,13,14,17,20,22,23][j];
   box(96-half,53+j,2*half,1,dark);box(98-half,53+j,2*half-4,1,j<5?'#665368':'#484059');
   box(98-half,53+j,3,1,'#b9917b');box(91+half,53+j,3,1,'#806785');
  }
  for(let j=0;j<7;j++){
   box(53+j*3,49+j,22-j*2,1,dark);
   if(j<5)box(56+j*3,50+j,18-j*2,1,j===0?shine:'#ac8b88');
  }
  box(67,48,60,7,dark);box(68,49,58,4,'#8c8298');box(68,49,58,1,shine);
  box(68,50,58,1,'#e6c6ab');box(68,53,58,1,'#5f536e');
  box(73,67,46,4,dark);box(74,68,44,2,'#9c8290');box(74,68,44,1,'#edb877');
  shape(91,56,['.......ggg','.....ggcdg','ggg.ggccg.','gdgggcbgg.','.gcggbgg..','..gbgb....','....b.....','....b.....'],palette);
  return c;
 }
 function hammer(){
  const c=canvas(22,24,'lf-hammer'),{box,shape}=painter(c);
  box(9,3,5,20,'#2d1922');box(10,5,3,17,'#9b4925');box(10,6,1,15,'#ffc261');
  for(let y=14;y<22;y+=3)box(10,y,3,1,'#56241c');
  shape(0,0,[
   '.xxxxx...xxxxx...xxxx.','xddddxxxxxgggxxxxdddcx','xcbbbcddddgggddddcbbcx',
   'xcbbbcbbbbgcgbbbbcbbcx','xbaaabaaaagggaaaabaaax','xbaaabaaaagcgaaaabaaax',
   'xbaaabaaaagggaaaabaaax','xbbbbbaaaaggaaaaabbbbx','xccccxxxxxgggxxxxccccx','.xxxxx...xxxxx...xxxx.'
  ],{x:'#241521',a:'#514059',b:'#807491',c:'#e7c3aa',d:'#fff2cf',g:'#ef9729'});
  return c;
 }
 return Object.freeze({hearth,hammer});
})();
