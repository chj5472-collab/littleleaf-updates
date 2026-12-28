const {createCanvas}=require('@napi-rs/canvas'),{text,box}=require('./review.cjs'),fs=require('fs')
async function run(){
 const old=await require('./militia.cjs').setup(),current=await require('./cap.cjs').setup()
 const a=createCanvas(1280,812),g=a.getContext('2d');box(g,0,0,1280,812,0,'#102524')
 text(g,'L I T T L E   L E A F     /     W A R R I O R     0 1',36,43,17,'#88ceb0')
 text(g,'민병대 가죽모와 후드 망토',36,94,34,'#fff1cc')
 for(let [i,label] of ['이전 착용','수정 후','대검 공격','밧줄 등반'].entries()){
 const x=112+i*287
 text(g,label,x+138,150,21,i===1?'#ffdb8e':'#c2e1d5','center')
 for(let [j,sex] of ['male','female'].entries()){
 const y=171+289*j
 box(g,x,y,276,279,13,i===1?'#e9c680':'#25403a');box(g,x+2,y+2,272,275,12,'#49635e')
 if(i===0)text(g,j?'여':'남',57,y+147,26,'#ebebdb','center')
 g.save();g.beginPath();g.rect(x+3,y+3,270,273);g.clip()
 g.imageSmoothingEnabled=false
 let [m,k,s]=i===3?['rope',1,3.2]:i===2?['attack',3,2.76]:['idle',0,2.83]
 let f=require('./frames.json').actors[sex][m].frames[k]
 let [hx,hy]=f.joints.head
 g.translate(x+138,y+(i===3?96:117));g.scale(s,s)
 if(i===3){box(g,-2,-50,4,115,1,'#976739');for(let l=-45;l<52;l+=4)box(g,-1,l,2,3,0,'#ecc67c')}
 g.drawImage((i?current:old)[sex][m][k],-hx,-hy);g.restore()
 }
 }
 text(g,'Lv.10    /    귀덮개 길이 조정    ·    앞머리 노출    ·    어깨 덮개와 잠금쇠 추가',38,786,20,'#a9d2c3')
 fs.writeFileSync('LittleLeaf-Cap-Cape.png',a.toBuffer('image/png'))
}
run()
