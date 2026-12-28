const {createCanvas,Path2D}=require('@napi-rs/canvas')
// The folded hood, shoulder panel and fastening share a neck origin.
// Shorten the front fold when the arm is raised.
module.exports=function mantle(g,f,sex,m,k,body){
 const female=sex==='female',hit=m==='hit',u=f.unit,[cx,cy]=f.joints.cape
 const lift=m==='attack'?[0,3,8,10,7,3,0][k]:m==='punch'?[0,1,5,8,3,0][k]:m==='jump'?3:0
 const x=cx+u*(hit?(female?[-3,0,-2,-1][k]:[-6,8,-12,-5][k]):m==='attack'?[-2,-4,-3,-4,-6,-3,0][k]:m==='rock'&&k===2?-9:m==='jump'?-4:m==='punch'?-4:0)
 const y=cy+u*(hit?(female?-7:[-6,-9,-8,-6][k]):m==="attack"?-4:m==="jump"?-4:-3)
 const b=createCanvas(68,50),c=b.getContext('2d')
 c.translate(31,14);c.lineJoin='round'
 function draw(color,path,edge=null,w=1.25){
  const p=new Path2D(path);c.fillStyle=color;c.fill(p);if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p)}
 }
 const ink='#2c1c17',dark='#483322',shade='#67502f',mid='#8b7043',gold='#bb9c60',light='#d6b779'
 const h=22-lift
 draw(shade,'M-21 16Q-24 9 -17 3L-12 0Q-6 -4 3 -2L14 2L18 9L-9 19Z',ink)
 draw(mid,'M-21 11L-16 4L-7 1L-4 2L-11 7Z')
 draw(gold,'M-18 6L-12 1L-5 0L-9 2Z')
 draw(dark,'M-22 13L-15 9L-6 4L-9 10L-16 15Z')
 draw(mid,`M-22 ${h+5}Q-17 10 -11 5Q-5 -2 7 0L18 4L24 10L23 17L18 15Q12 ${h+1} 1 ${h}L-5 ${h-2}L-11 ${h+3}L-14 ${h}Z`,ink)
 draw(shade,`M-20 ${h+3}L-11 10L-6 8L-13 ${h-2}L-2 10L-5 ${h-3}Q9 ${h-3} 19 12Q8 ${h+1} 0 ${h-1}L-6 ${h-3}L-11 ${h+2}L-14 ${h-1}Z`)
 draw(gold,`M-9 ${h-5}Q-5 6 2 5L11 6Q4 8 -1 10Z`)
 draw(light,'M-7 6L-1 2L7 2L0 4Z')
 draw(shade,'M-4 12Q5 9 16 10L8 12Z')
 draw(gold,`M0 ${h-4}L12 12L17 12L11 ${h-4}Z`)
 draw(shade,'M-14 5Q-8 -3 1 -3Q11 -4 20 6L24 11L16 8Q-3 -1 -14 5Z',dark)
 draw(gold,'M-12 3Q1 -7 15 3L19 8Q5 -1 -12 3Z')
 draw(light,'M-6 0L1 -2L8 0L2 -1Z')
 c.translate(21,12-lift*.25)
 draw('#b97531','M-1 2L-3 9L-1 8L0 4L2 7L3 6L1 2Z',ink,1)
 draw('#b45f20','M-3 0L0 -3L3 -1L3 2L1 4L-2 3Z',ink)
 draw('#ffce65','M-2 -1L0 -2L2 -1L1 2L-1 2Z')
 c.fillStyle='#fff2b1';c.fillRect(-1,-1,2,1)
 g.save();g.translate(x,y);g.scale(u,u);g.imageSmoothingEnabled=false
 g.drawImage(b,-31,-14)
 g.restore()
}
