const {createCanvas,Path2D}=require('@napi-rs/canvas')
const tau=2*Math.PI
function swing(f,sex,t){
 const female=sex==='female',q=f.joints,[gx,gy]=q.grip
 const x=gx+(female?9:8),y=gy-39
 const a=.305*Math.cos(t-.22)-.122
 const angle=.306+a*.46+.025*Math.sin(t-.45)
 const hand=[x+(gx-x)*Math.cos(a)-(gy-y)*Math.sin(a),y+(gx-x)*Math.sin(a)+(gy-y)*Math.cos(a)]
 return {x,y,a,angle,hand}
}
function lift(body,f,sex,t){
 const {x,y,a,hand,angle}=swing(f,sex,t),female=sex==='female'
 const [gx,gy]=f.joints.grip
 const arm=createCanvas(280,260),c=arm.getContext('2d'),b=body.getContext('2d')
 const edge=new Path2D(female?"M1 -40 Q9 -53 19 -40 L14 -29 L14 -23 L10 -17 L8 -16 L6 -7 L7 -3 L5 4 L2 8 L-2 8 L-6 5 L-7 0 L-4 -6 L-1 -17 L-4 -19 L-3 -28Z":"M1 -41 Q10 -51 17 -39 L11 -29 L12 -24 L9 -16 L7 -15 L5 -7 L6 -2 L5 4 L2 9 L-2 9 L-7 5 L-7 0 L-5 -7 L-4 -17 L-7 -19 L-6 -28 L-3 -31Z")
 const ox=gx
 c.save();c.translate(ox,gy);c.clip(edge);c.drawImage(body,-ox,-gy);c.restore()
 b.save();b.translate(ox,gy);b.clip(edge);b.clearRect(-30,-55,60,72);b.restore()
 // The shirt side, belt and upper trousers hidden under the resting arm.
 b.save();b.translate(gx,gy)
 function path(fill,p,stroke='#352020',w=1.2){
  const shape=new Path2D(p);b.fillStyle=fill;b.fill(shape)
  if(stroke){b.strokeStyle=stroke;b.lineWidth=w;b.stroke(shape)}
 }
 b.lineJoin='round'
 path('#997044','M-6 -8L16 -9L18 8L9 10L1 11L-5 10L-6 5Z',null)
 path('#b89263','M-5 -5L12 -3L12 5L8 8L2 10L-4 8Z',null)
 b.translate(female?0:-1,female?2:0)
 path('#794124','M0 -44L12 -45L14 -21L9 -12L-3 -13L-1 -23L-3 -34Z')
 path('#9b5931','M4 -36L12 -37L11 -24L1 -22Z',null)
 path('#854923','M-2 -19L10 -20L14 -2L8 -4L5 -2L-8 -3Z')
 path('#bd8556','M-4 -8L6 -14L9 -6L-6 -5Z',null)
 path('#5e2c1c','M-2 -23L14 -23L14 -17L-2 -17Z')
 path('#9b4d2c','M0 -22L13 -22L13 -20L0 -19Z',null)
 b.restore()
 b.save();b.globalCompositeOperation="destination-over";b.translate(gx,gy);path("#a37c50","M-6 -9L26 -10L27 7L19 12L9 14L0 12L-4 9Z","#593b2c");b.restore()
 return {hand,angle,draw(g){g.save();g.translate(x,y);g.rotate(a);g.drawImage(arm,-x,-y);g.restore()}}
}
module.exports={lift,swing,tau}
