const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
;(async()=>{
const loaded={},map0=require('./kit/anchors.json')
for(let k of ['leaf.png','helmet.png',...Object.keys(map0).map(k=>k+'-zones.png'),'pauldron.png',...Object.keys(map0).flatMap(x=>['','-base','-cloth','-blue','-red'].map(s=>x+s+'.webp'))])loaded[k]=await loadImage('kit/'+k)
const els={},fake=()=>({append(){},dataset:{},classList:{toggle(){}},getContext(){return createCanvas(900,435).getContext('2d')}})
const document={getElementById:id=>els[id]??=fake(),createElement:tag=>tag==='canvas'?createCanvas(100,100):fake(),querySelectorAll:()=>[]},requestAnimationFrame=()=>{}
let code=fs.readFileSync('Adventurer-Wardrobe.html','utf8').split('<script>')[1].split('</script>')[0]
new Function(code)
eval(code.replace(/function img\(path\).*?\n/,'function img(path){return loaded[path]}\n')+';('+run.toString()+')()')
function run(){
 tick(1);el('flip').onclick();el('speed').onclick();el('play').onclick();tick(800)
 if(facing!==-1||rate!==.5||playing)throw Error('controls')
let grid=createCanvas(1190,2280),gg=grid.getContext('2d')
gg.fillStyle='#34404d';gg.fillRect(0,0,1190,2280)
let idx=0
for(let k in map)for(let n=0;n<map[k].length;n++){
 let x=idx%7*170,y=Math.floor(idx/7)*190
 choose('royal');gg.save();gg.beginPath();gg.rect(x,y,170,190);gg.clip()
 draw(gg,k,n,x+85,y+184,k.includes('hit')?.7:.46,true)
 gg.restore();idx++
}
fs.writeFileSync('/tmp/full.png',grid.toBuffer('image/png'))
if(process.argv[2]==='check')return
if(process.argv[2]==='export'){
const assert=require('assert')
let checked=0
for(let k in map){
 const dir='layers/'+k.split('/')[0];fs.mkdirSync(dir,{recursive:true})
 const N=map[k].length,w=480,h=480
 for(const part of ['legs','shoes','hands','hair','helmet','cape']){
  const canvas=createCanvas(w*N,h),g=canvas.getContext('2d')
  choose('plain');gear[part]=1
  for(let n=0;n<N;n++){
   const f=img(k+'.webp'),fw=f.width/N,fh=f.height
   g.save();g.translate(w*n+(w-fw)/2,h-(fh===320?290:fh===360?350:380)-24)
   if(part==='helmet')hat(g,k,n)
   else if(part==='cape')cloak(g,k,n)
   else paint(g,k,n,fw,fh)
   g.restore()
   const buf=g.getImageData(n*w,0,w,h).data
   assert(buf.some((v,j)=>j%4===3&&v>100),k+n+part)
   checked++
  }
  fs.writeFileSync('layers/'+k+'-'+part+'.png',canvas.toBuffer('image/png'))
 }
}
console.log(checked+' layers exported')

return
}
 fs.mkdirSync('pv',{recursive:true})
 let a=createCanvas(1080,370),q=a.getContext('2d'),num=0
 for(const state of ['idle','walk','attack','punch','rock','jump','hit']){
 for(let frame=0;frame<map['male/'+state].length;frame++){
 let grad=q.createLinearGradient(0,0,0,370);grad.addColorStop(0,'#15262e');grad.addColorStop(1,'#304844');q.fillStyle=grad;q.fillRect(0,0,1080,370)
 q.fillStyle='#526964';q.fillRect(540,25,1,310)
 for(let j=0;j<4;j++){
  let x=135+270*j,y=337
  q.fillStyle=j%2?'#acffce':'#dadac5';q.font='bold 15px sans-serif';q.textAlign='center';q.fillText(['BASIC','ROYAL','BASIC','MAPLE'][j],x,35)
  q.fillStyle='#132626aa';q.beginPath();q.ellipse(x,y,68,8,0,0,7);q.fill()
  const heights={idle:[338,334],walk:[333,330],attack:[310,310],jump:[317,307],rock:[324,322],punch:[333,332],hit:[206,206]}
  choose(j===1?'royal':'forest');draw(q,(j<2?'male/':'female/')+state,frame,x-9,y,233/heights[state][+(j>=2)],j%2)
 }
 fs.writeFileSync('pv/'+String(num++).padStart(2,'0')+'.png',a.toBuffer('image/png'))
 }}
}
})()
