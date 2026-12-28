const {generate,actors,order,names,text,box}=require('./moving.cjs'),{createCanvas}=require('@napi-rs/canvas'),{spawn}=require('child_process'),{once}=require('events')
const {generate:before}=require('./sync.cjs')
async function main(){
 const sets=[await before(),await generate()]
 const child=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1200x816','-r','30','-i','-','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','LittleLeaf-Stride-Compare.mp4'],{stdio:['pipe','inherit','inherit']})
 const close=once(child,'close')
 const a=createCanvas(1200,816),g=a.getContext('2d')
 const list=['walk','jump','hit','death','attack','punch','rock','rope','idle']
 for(let [index,m] of list.entries()){
  const n=sets[1].male[m].length
  for(let pass=0;pass<(m==="walk"?7:2);pass++)for(let k=0;k<n;k++){
   box(g,0,0,1200,816,0,'#102524')
   text(g,'민병대  /  '+names[m],38,54,28,'#f8ebcd')
   text(g,'0'+(index+1)+'   /   09',1160,54,19,'#96cbb4','right')
   for(let [col,frames] of sets.entries()){
    const x=90+548*col
    text(g,col?'수정 후':'이전',x+265,101,23,col?'#a2ebcb':'#cfdbd7','center')
    for(let [j,sex] of actors.entries()){
     const y=122+j*320
     if(!col)text(g,j?'여':'남',43,y+161,24,'#f8ebcd','center')
     box(g,x,y,530,302,12,col?'#32534c':'#344a4b')
     const cx=x+265,base=y+265
     box(g,x+12,base,506,1,0,'#719587')
     box(g,cx,y+14,1,249,0,'#496760')
     if(m==='rope')box(g,cx-4,y,8,302,0,'#ac8750')
     g.drawImage(frames[sex][m][Math.floor(k*frames[sex][m].length/n)],cx-245,base-253)
    }
   }
   const rate={idle:6,walk:30,attack:9,rock:9,jump:8,hit:9,death:12,punch:9,rope:7}[m]
   const slow=+(m==="walk"?pass>=4:pass>0);text(g,slow?'느리게 보기':'기본 속도',89,790,18,'#afcebd')
   text(g,(k+1)+' / '+n+' 프레임',1165,790,18,'#afcebd','right')
   const buf=Buffer.from(g.getImageData(0,0,1200,816).data.buffer)
   const count=Math.round((k+1)*30*(1+slow)/rate)-Math.round(k*30*(1+slow)/rate)+(m==='death'&&k===9?20:0)
   for(let t=0;t<count;t++)if(!child.stdin.write(buf))await once(child.stdin,'drain')
  }
 }
 child.stdin.end();if((await close)[0])throw Error('encode')
}
main()
