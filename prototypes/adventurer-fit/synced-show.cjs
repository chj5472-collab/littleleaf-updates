const {generate,actors,order,names,text,box}=require('./sync.cjs'),{createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),{spawn}=require('child_process'),{once}=require('events')
const gold='#ffda91',mint='#97dfbe',light='#fbefd4',back='#102524'
function stage(g,x,y,w,h){
 const c=g.createRadialGradient(x+w*.5,y+h*.54,0,x+w*.5,y+h*.54,w*.65)
 c.addColorStop(0,'#53726a');c.addColorStop(1,'#1e3838');box(g,x,y,w,h,16,c)
}
function draw(g,img,m,k,cx,base,s){
 g.save();g.translate(cx,base);g.scale(s,s)
 if(m==='rope'){
 box(g,-4,-294,8,320,2,'#593923')
 for(let j=0;j<42;j++){g.fillStyle='#d2a15e';g.fillRect(-3,j*8-298+k%2*4,6,6);g.fillStyle='#f6d897';g.fillRect(-2,j*8-298+k%2*4,2,4)}
 }else{
 g.beginPath();g.ellipse(m==='death'&&k>4?-30:0,1,m==='death'&&k>4?102:54,7,0,0,Math.PI*2);g.fillStyle='#0e232364';g.fill()
 }
 g.drawImage(img,-245,-253);g.restore()
}
async function main(){
 const frames=await generate()
 let a=createCanvas(1320,1020),g=a.getContext('2d')
 box(g,0,0,1320,1020,0,back)
 text(g,'L I T T L E   L E A F      /      W A R R I O R     0 1',30,40,16,mint)
 text(g,'Lv.10   민병대 세트',30,90,36,light)
 text(g,'왼쪽 남자   ·   오른쪽 여자     /     모험가 공통 체형',1288,84,20,mint,'right')
 for(let [i,m] of order.entries()){
  let x=28+i%3*424,y=119+Math.floor(i/3)*297,k=[0,3,3,3,3,2,2,1,9][i]
  stage(g,x,y,414,280)
  text(g,'0'+(i+1),x+18,y+35,17,gold);text(g,names[m],x+55,y+36,21,light)
  for(let [j,sex] of actors.entries())draw(g,frames[sex][m][k],m,k,x+[102,303][j]+(m==='attack'?-38:m==='death'?27:m==='jump'?-40:m==='hit'?(j?-15:39):0),y+249,m==='hit'?.73:m==='attack'?.76:m==='death'?.75:m==='rope'?.68:.87)
 }
 fs.writeFileSync('LittleLeaf-Militia-Sync.png',a.toBuffer('image/png'))
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r','24','-i','-','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','LittleLeaf-Militia-Sync.mp4'],{stdio:['pipe','inherit','inherit']})
 const close=once(ff,'close')
 a=createCanvas(1280,720);g=a.getContext('2d')
 for(let [i,m] of order.entries()){
  const n=frames.male[m].length,delay=[8,3,3,3,3,3,4,3,3][i]
  for(let loop=0;loop<2;loop++)for(let k=0;k<n;k++){
   box(g,0,0,1280,720,0,back)
   text(g,'L I T T L E   L E A F      /      L v . 1 0     민병대 세트',40,47,19,mint)
   text(g,names[m],40,107,40,light);text(g,'0'+(i+1)+'   /   09',1235,100,25,gold,'right')
   for(let [j,sex] of actors.entries()){
    const x=40+610*j
    stage(g,x,140,590,450)
    text(g,j?'여자 모험가':'남자 모험가',x+27,182,21,light)
    draw(g,frames[sex][m][k],m,k,x+295+(m==='attack'?-32:m==='death'?22:0),541,m==='rope'?1.30:1.48)
   }
   text(g,['가죽모와 어깨를 덮는 후드 망토','손잡이와 망토 자락','도약과 착지','철 대검의 궤적','맨손 전환','투척하는 손과 모자','등에 멘 대검과 망토','피격 시 장비 위치','넘어질 때의 장비 위치'][i],42,645,22,light)
   text(g,(k+1)+'  /  '+n+' 프레임',1235,645,19,mint,'right')
   for(let t=0;t<n;t++)box(g,40+1200*t/n,673,1200/n-6,6,3,t<=k?gold:'#36534a')
   let buf=Buffer.from(g.getImageData(0,0,1280,720).data.buffer)
   for(let t=0;t<delay+(m==='death'&&k===9?22:0);t++)if(!ff.stdin.write(buf))await once(ff.stdin,'drain')
  }
 }
 ff.stdin.end();if((await close)[0])throw Error('ffmpeg')
}
main()
