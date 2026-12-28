const {generate,actors,text,box}=require('./moving.cjs'),{createCanvas}=require('@napi-rs/canvas'),{spawn}=require('child_process'),{once}=require('events')
async function main(){
 const {male,female}=await generate(),a=createCanvas(1200,680),g=a.getContext('2d')
 const child=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1200x680','-r','30','-i','-','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','LittleLeaf-Militia-Walk.mp4'],{stdio:['pipe','inherit','inherit']})
 const close=once(child,'close')
 for(let i=0;i<180;i++){
  const k=i%18
  box(g,0,0,1200,680,0,'#102723')
  text(g,'L I T T L E   L E A F     /     0 1',40,48,18,'#a1d2b8')
  text(g,'민병대 세트   ·   걷기',40,99,34,'#ffe9ba')
  text(g,'Lv.10   /   철 대검과 후드 망토',1160,99,20,'#c5d9ce','right')
  for(let [j,actor] of [male,female].entries()){
   const x=34+j*578
   const c=g.createRadialGradient(x+277,380,0,x+277,380,385)
   c.addColorStop(0,'#54766c');c.addColorStop(1,'#1e3b38')
   box(g,x,132,554,512,16,c)
   text(g,j?'여자 모험가':'남자 모험가',x+24,175,19,'#f0e6d0')
   g.save();g.beginPath();g.rect(x,181,554,439);g.clip()
   box(g,x,563,554,2,0,'#709081')
   for(let l=0;l<12;l++)box(g,x+l*60-(i*10)%60,570,25,2,0,'#607d71')
   g.beginPath();g.ellipse(x+274,563,103,10,0,0,2*Math.PI);g.fillStyle='#0e242580';g.fill()
   g.drawImage(actor.walk[k],x+268-245*1.66,564-253*1.66,490*1.66,274*1.66)
   g.restore()
  }
  if(!child.stdin.write(Buffer.from(g.getImageData(0,0,1200,680).data.buffer)))await once(child.stdin,'drain')
 }
 child.stdin.end();if((await close)[0])throw Error('encode')
}
main()
