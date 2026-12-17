from PIL import Image
import json, numpy as np
from scipy import ndimage as nd
from pathlib import Path
A=json.load(open('kit/anchors.json'))
D=json.load(open('shoulders.json'))
# Head centre at brow level. Boot tops and ground direction in half scale.
heads=[(98,49)]*6+[(86,36),(83,36),(83,36),(85,36),(83,36),(82,37),
 (103,61),(114,65),(107,61),(110,66),(120,69),(115,67),(104,62),
 (103,49),(134,54),(109,59),(120,63),(116,60),(99,50),
 (99,53),(98,54),(84,57),(110,57),(113,60),(99,54),
 (98,59),(113,74),(129,65),(140,65),(106,88),(73,72),(109,77),
 (77,68),(69,68),(80,77),(76,69)]
boots=[(91,157,0,101,157,0)]*6+[(65,145,-15,101,143,26),(70,137,-65,88,147,0),(69,141,-28,76,147,0),(62,144,-16,101,144,24),(68,137,-62,80,147,0),(69,136,-61,86,147,0),
 (80,161,-22,117,159,0),(78,160,-24,121,158,-6),(78,157,-30,122,157,0),(81,157,-27,122,157,0),(80,157,-28,123,157,0),(84,158,-22,120,158,0),(85,159,-22,117,159,0),
 (85,158,-10,111,157,0),(106,156,-32,143,154,-8),(78,157,-37,125,156,0),(70,157,-38,134,156,-5),(79,157,-23,124,155,-5),(86,158,-8,111,157,0),
 (83,159,-15,111,158,0),(83,158,-15,111,158,0),(81,158,-18,121,159,0),(75,158,-30,119,158,0),(78,157,-29,115,158,0),(81,158,-12,110,158,0),
 (85,162,-5,109,161,0),(93,164,-24,118,163,-6),(95,157,-33,124,162,-31),(113,163,-42,151,143,-26),(91,164,-31,118,154,-32),(54,157,-32,90,165,27),(84,164,-30,119,161,-10),
 (67,129,-5,88,129,0),(65,126,-26,88,128,0),(63,129,-10,85,129,0),(65,128,0,85,129,0)]
hands=[None]*12+[(122,126),(131,119),(132,116),(122,119),None,(130,125),(122,126),(122,116),(150,104),(145,97),(173,91),(137,103),(121,120),(133,118),(125,74),(40,68),(159,80),(145,131),(119,124),(121,128),(129,134),(145,124),(165,111),(132,133),(91,124),(126,129),(94,108),(97,98),(92,115),(91,114)]
assert len(heads)==len(boots)==len(hands)==42
meta={}; stats=[]
def blobs(mask,minimum):
 lab,_=nd.label(mask);keep=np.bincount(lab.ravel())>minimum;keep[0]=False
 return keep[lab]
for sex in D:
 idx=0
 for key,pts in A.items():
  if key.split('/')[0]!=sex:continue
  path='kit/'+key;im=Image.open(path+'.webp').convert('RGBA');H=im.height;W=im.width//len(pts)
  sheet=Image.new('RGBA',im.size);meta[key]=[]
  yy,xx=np.mgrid[:H,:W]/2
  for j,(X,Y,t,L) in enumerate(pts):
   n=idx;idx+=1
   src=np.array(im.crop((j*W,0,(j+1)*W,H)))
   r,g,b,a=src.astype(float).transpose(2,0,1)
   hx,hy=heads[n];female=sex=='female';hit=n>=38;unit=.66 if hit else 1
   if female:
    if 6<=n<12:hx=[95,92,92,94,92,91][n-6];hy+=1
    elif hit:hx=[74,62,77,74][n-38];hy=[67,68,70,68][n-38]
    else:hx+=1
   dx=(xx-hx)/unit;dy=(yy-hy)/unit
   shoulder=D[sex][n];sx,sy=shoulder[:2]
   # Neck fastening independent of forward arm
   ax=hx-11*unit;ay=hy+27*unit
   if n==27:ax=hx+4
   meta[key].append([hx,hy,ax,ay,unit])
   ok=(a>128)
   id=np.zeros(a.shape,np.uint8);trim=np.zeros_like(id);light=np.zeros_like(id)
   # cloth and boots
   lo=sy+(31 if n not in (32,33,34,35,36,37) else 19)*unit
   if 6<=n<12:lo=sy+30
   leg=(yy>lo)&(r>48)&(r<223)&(r-g>12)&(r-b>18)&(g<146)&ok
   leg&=(g-b<.68*(r-g)+4)
   if hit:leg=(yy>108)&(r>42)&(r<193)&(g<123)&(b<114)&(r-g>5)&ok&((yy>125)|((g-b<11)&(r-g<56)))
   leg&=(r<193)
   score=np.full(id.shape,-90.)
   for tx,ty,deg in np.array(boots[n]).reshape(2,3):
    if female and 6<=n<12:tx+=6;ty-=1
    rad=np.deg2rad(deg)
    u=((xx-tx)*np.cos(rad)-(yy-ty)*np.sin(rad))/unit
    v=((xx-tx)*np.sin(rad)+(yy-ty)*np.cos(rad))/unit
    score=np.maximum(score,np.where((u>-13)&(u<14+np.maximum(0,v-12)*.72)&(v<37),v,-90))
   boot=(score>=-1.2)|((score>-6)&(g-b>.41*(r-g))&(r>132))
   if hit:boot=(yy>122)&(g-b>8)|(yy>132)
   if n<32:boot|=(yy>max(boots[n][1],boots[n][4])+9*unit)
   leg=blobs(leg,18)
   id[leg]=1;id[leg&boot]=2
   light[leg]=np.clip((r[leg]-42)*1.78,0,255)
   trim[(id==2)&(score>=1)&(score<3.3)]=1
   # hair and long ponytail
   hairzone=((dy<8)&(dx>-39)&(dx<32))|((dy<24)&(dx<0)&(dx>-42))
   if female:hairzone|=(dx<-15)&(dx>-63)&(dy<64)&(dy>0)&(xx<sx-7*unit)
   if hit and female:hairzone|=(dx<36)&(dx>20)&(dy<48)&(yy<102)
   hair=hairzone&ok&(r-g>17)&(r-b>24)&(r<242)&(g<151)&(b<118)&(r>51)&(g-b<.79*(r-g)+5)
   hair&=~((dx>0)&(dy>4)&(r>185))
   hair=blobs(hair,24)
   id[hair]=4;light[hair]=np.clip((r[hair]-52)*1.39,0,255)
   # gloves. preserve cuff, sword guard and stone
   gx=X/2-6*unit*np.cos(t);gy=Y/2-6*unit*np.sin(t)
   sg=hands[n]
   if hit and female:sg=[(61,105),(65,102),(56,106),(61,105)][n-38]
   for m,center in enumerate([(gx,gy),sg]):
    if not center:continue
    cx,cy=center;rad=(13.2 if n==28 or not m else 11.8)*unit
    zone=((xx-cx)**2+(yy-cy)**2)<rad**2
    skin=(r>147)&(g>76)&(b>37)&(r-g>23)&(g-b>10)&(g-b<1.2*(r-g)+13)&(b<194)&ok
    if not m:skin&=((xx-X/2)*np.cos(t)+(yy-Y/2)*np.sin(t)<-1.4*unit)
    skin&=~((dx**2+(dy-7)**2)<18**2)
    gl=blobs(zone&skin,12)
    id[gl]=3;light[gl]=np.clip((g[gl]-58)*1.42,0,255)
    trim[gl&(np.hypot(xx-cx,yy-cy)>rad-2)]=1
   trim[(id!=2)&(id!=3)]=0
   stats.append((sex,n,*(np.sum(id==k) for k in range(1,5))))
   data=np.stack([id,light,trim,np.where(id>0,255,0).astype(np.uint8)],axis=2)
   sheet.paste(Image.fromarray(data),(W*j,0))
  sheet.save(path+'-zones.png')
json.dump(meta,open('rig.json','w'))
print([k for k in stats if min(k[2:])<30])
