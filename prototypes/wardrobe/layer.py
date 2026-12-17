from PIL import Image, ImageDraw
import numpy as np,scipy.ndimage as nd,json
from pathlib import Path
D=json.load(open('shoulders.json'))
A=json.load(open('kit/anchors.json'))
for gender in D:
 idx=0
 for key in A:
  if not key.startswith(gender): continue
  path='kit/'+key
  im=Image.open(path+'.webp').convert('RGBA')
  w=im.width//len(A[key]);h=im.height
  layers={k:Image.new('RGBA',im.size) for k in ('cloth','blue','red','body')}
  for n in range(len(A[key])):
   src=np.array(im.crop((w*n,0,w*(n+1),h)))
   r,g,b,a=src.astype(float).transpose(2,0,1)
   x,y,t,*size=D[gender][idx];idx+=1
   yy,xx=np.mgrid[:h,:w];scale=.62 if size==[15] else 1
   zone=(yy>2*y-48*scale)&(yy<2*y+91*scale)&(abs(xx-2*x)<103*scale)
   strength=g-b-.78*(r-g)
   core=(strength>10)&(r<197)&(g>43)&(a>140)&zone&(b<111)
   core=nd.binary_opening(core,iterations=1)
   lab,count=nd.label(core)
   keep=np.bincount(lab.ravel())>32;keep[0]=False
   core=keep[lab]
   mask=nd.binary_closing(core,iterations=2)
   mask|=nd.binary_dilation(mask,iterations=3)&(strength>-3)&(a>160)&(r<185)&(g>32)
   mask=nd.binary_fill_holes(mask)&(a>180)&(r<209)
   assert mask.sum()>180,(key,n)
   cloth=src.copy();cloth[~mask]=0
   body=src.copy();body[mask]=0
   assert np.array_equal(body|cloth,src)
   layers['cloth'].paste(Image.fromarray(cloth),(w*n,0));layers['body'].paste(Image.fromarray(body),(w*n,0))
   # Keep a dark seam around foreground arm and belt, highlight fabric folds.
   z=.63*g+.37*r
   border=nd.distance_transform_edt(mask)
   for kind,pal in [('blue',[[22,23,46],[29,39,85],[32,66,153],[53,110,209],[130,209,253]]),('red',[[55,17,30],[100,24,43],[162,42,51],[211,68,61],[255,141,89]])]:
    out=cloth.copy()
    for k in range(3):
     out[:,:,k][mask]=np.interp(z[mask],[42,76,108,142,182],np.array(pal)[:,k])
    seam=mask&(border<1.5)
    out[seam,:3]=out[seam,:3]*.75
    trim=mask&(border<=4)&(border>=2)&(yy>2*y+48*scale)&(~np.roll(mask,-5,axis=0))
    out[trim,:3]=np.array([249,193,84])
    layers[kind].paste(Image.fromarray(out),(w*n,0))
  for k,layer in layers.items():layer.save(path+'-'+k+'.webp',lossless=True,method=2)
