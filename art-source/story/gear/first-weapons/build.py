from PIL import Image, ImageDraw, ImageFont
import json, sys
from pathlib import Path
OUT=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
OUT.mkdir(parents=True,exist_ok=True)
# The eight established armor palettes; pixels are drawn on a 96px transparent grid.
SETS=[
('warrior','lion','붉은 사자의 맹세','8f2630','e9b44b','fff0b2','f16a36'),
('warrior','citadel','빙벽의 수호자','325d83','85c9ec','e8fbff','48e4fa'),
('mage','stars','별을 읽는 자','452572','b381e6','f2e1ff','b6eaff'),
('mage','sun','새벽의 기도','718b62','dfc278','fff9dc','9bedc7'),
('archer','grove','숲의 감시자','4b4128','9cb44b','e4de99','76d153'),
('archer','falcon','창공의 송골매','315583','84b8ee','eef8ff','e6bc70'),
('fighter','tiger','맹호의 포효','70412b','ed9432','ffe3a1','fc5d27'),
('fighter','dragon','흑룡의 숨결','352839','a33c58','e3b9cf','f74963')]
TYPES={'warrior':[('greatsword','대검'),('dualBlades','쌍검'),('swordShield','검과 방패')], 'mage':[('staff','지팡이'),('spellbook','마법서'),('distanceStaff','디스턴스 스태프'),('orb','마력 보주')], 'archer':[('shortbow','단궁'),('longbow','장궁'),('crossbow','쇠뇌')], 'fighter':[('handWrap','권갑 붕대'),('leatherFist','가죽 권갑'),('ironFist','철제 권갑')]}
def icon(kind,colors,setid):
    im=Image.new('RGBA',(96,96)); d=ImageDraw.Draw(im)
    dark,mid,light,gem=['#'+x for x in colors]; outline='#221d2a'; deep='#352937'
    def p(pts,c):d.polygon(pts,fill=c,outline=outline)
    def f(pts,c):d.polygon(pts,fill=c)
    def l(pts,c,w=1):d.line(pts,fill=c,width=w)
    def rect(xy,c):d.rectangle(xy,fill=c)
    def crystal(x,y,r=7):
        p([(x,y-r),(x+r,y-1),(x+2,y+r),(x-4,y+r-2),(x-r,y)],gem)
        f([(x,y-r+2),(x+r-2,y-1),(x,y+1)],light)
        f([(x-r+2,y),(x,y+1),(x+1,y+r-2)],dark);rect((x-2,y-2,x,y),light)
    def emblem(x,y,r=7):
        if setid in ['lion','tiger','dragon','falcon']:
            p([(x-r,y-r//2),(x-r//2,y-r),(x,y-r//2),(x+r//2,y-r),(x+r,y-r//2),(x+r-1,y+3),(x,y+r),(x-r+1,y+3)],mid)
            f([(x-r+3,y-2),(x-1,y-3),(x-2,y),(x-r+3,y+1)],light)
            f([(x+2,y-3),(x+r-3,y-2),(x+r-3,y+1),(x+2,y)],light)
            rect((x-1,y+2,x+1,y+4),dark)
        elif setid in ['grove','sun']:
            p([(x-r,y+3),(x-r+2,y-r//2),(x+r,y-r),(x+r-2,y+3),(x,y+r)],mid)
            l([(x-r+2,y+4),(x+r-2,y-r+2)],light,2)
        else:
            crystal(x,y,r)
    def sword(x,y,scale=1,angle=-38):
        a=Image.new('RGBA',(96,96)); q=ImageDraw.Draw(a)
        def poly(pts,c):q.polygon(pts,fill=c,outline=outline)
        poly(([(48,3),(58,18),(56,27),(61,33),(55,39),(57,47),(63,52),(61,60),(51,60),(51,76),(55,81),(49,86),(42,81),(45,76),(45,60),(35,60),(33,52),(39,47),(41,39),(35,33),(40,27),(38,18)] if setid=='citadel' else [(48,3),(61,20),(60,29),(57,47),(65,50),(62,57),(57,62),(51,60),(51,76),(55,81),(49,86),(42,81),(45,76),(45,60),(36,62),(31,57),(30,50),(39,47),(36,29),(35,20)]),dark)
        poly([(48,5),(55,20),(54,47),(48,55),(41,47),(41,20)],mid)
        q.polygon([(48,7),(48,52),(43,47),(43,21)],fill=light)
        q.line([(52,19),(52,45),(48,50)],fill=gem,width=2)
        poly([(35,54),(44,56),(48,51),(52,56),(61,54),(58,60),(51,59),(48,64),(45,59),(38,60)],mid)
        q.polygon([(48,54),(52,58),(48,62),(44,58)],fill=gem)
        for yy in (67,71,75):q.line([(45,yy),(50,yy-2)],fill=light,width=2)
        q.polygon([(45,79),(49,77),(52,81),(48,84),(44,81)],fill=mid)
        if setid=='lion':q.line([(48,15),(50,19),(46,25),(50,31),(46,38)],fill=gem,width=2)
        elif setid=='citadel':q.line([(48,18),(44,27),(49,34),(44,40),(48,48)],fill=gem,width=2)
        a=a.resize((round(96*scale),round(96*scale)),Image.Resampling.NEAREST).rotate(angle,resample=Image.Resampling.NEAREST,expand=True)
        im.alpha_composite(a,(round(x-a.width/2),round(y-a.height/2)))
    if kind=='greatsword':sword(48,49,1.08,-42)
    elif kind=='dualBlades':sword(32,50,.77,-36);sword(64,50,.77,36)
    elif kind=='swordShield':
        sword(31,42,.85,-27)
        p([(50,29),(66,23),(83,29),(86,42),(82,59),(76,71),(66,79),(55,71),(48,58),(46,42)],dark)
        p([(51,32),(66,27),(81,32),(82,45),(78,60),(66,74),(55,62),(50,45)],mid)
        f([(66,29),(79,34),(79,46),(75,58),(66,71)],dark)
        l([(52,35),(52,44),(56,56),(61,64)],light,2)
        emblem(66,49,12)
    elif kind in ['staff','distanceStaff']:
        d.line([(20,84),(68,23)],fill=outline,width=9);d.line([(20,83),(68,23)],fill=dark,width=6);d.line([(20,82),(68,22)],fill=mid,width=3)
        for x,y in [(27,73),(36,61),(45,50),(53,40)]:
            l([(x-3,y-3),(x+3,y+3)],light,2)
        if kind=='staff':
            p([(54,27),(53,15),(63,5),(77,5),(87,15),(85,30),(73,40),(63,39),(66,32),(77,25),(77,15),(68,12),(62,17),(64,28)],mid)
            crystal(70,22,10);emblem(60,34,5)
            if setid=='sun':
                for x,y in [(58,12),(75,4),(87,17),(82,31)]:emblem(x,y,5)
            else:
                for x,y in [(55,11),(85,10),(87,31)]:crystal(x,y,4)
        else:
            p([(59,31),(58,20),(63,8),(72,14),(79,4),(85,14),(82,25),(88,31),(76,39),(68,34)],mid)
            crystal(74,23,12);l([(62,16),(66,11),(70,16)],light,2)
            p([(15,83),(19,75),(25,82),(22,90),(17,91)],mid);crystal(19,84,4)
    elif kind=='spellbook':
        p([(11,26),(32,18),(48,24),(66,18),(85,26),(87,66),(66,77),(48,70),(30,77),(9,68)],dark)
        f([(12,29),(32,22),(47,28),(47,65),(30,73),(13,65)],mid)
        f([(49,28),(66,22),(83,29),(83,65),(66,72),(49,65)],dark)
        p([(17,25),(32,21),(46,27),(46,60),(30,65),(17,60)],light)
        p([(50,27),(66,21),(79,25),(79,60),(66,65),(50,60)],light)
        for yy in [33,38,43,52,56]:
            l([(21,yy),(31,yy-3),(41,yy+1)],mid);l([(55,yy+1),(65,yy-3),(75,yy)],mid)
        emblem(32,44,7);crystal(65,44,7)
        l([(48,28),(48,69)],gem,2);p([(70,63),(76,63),(76,83),(73,78),(70,83)],gem)
    elif kind=='orb':
        p([(48,7),(65,12),(78,25),(84,44),(78,62),(64,75),(48,81),(31,75),(17,62),(12,44),(18,25),(31,12)],dark)
        p([(48,12),(64,17),(74,29),(78,44),(73,58),(61,70),(48,75),(33,70),(23,58),(18,44),(24,29),(35,17)],mid)
        d.ellipse((25,21,70,66),fill=gem,outline=outline,width=2)
        d.ellipse((29,25,65,61),fill=mid);d.arc((30,25,64,59),185,300,fill=light,width=3)
        crystal(48,43,15)
        for x,y in [(48,10),(17,44),(79,44),(48,77)]:emblem(x,y,5)
        p([(40,75),(48,85),(56,75),(55,87),(48,91),(41,87)],mid)
    elif kind in ['shortbow','longbow']:
        long=kind=='longbow'; top=8 if long else 17; bottom=88 if long else 79
        # string runs behind the recurved arms
        l([(32,top+3),(22,48),(32,bottom-3)],light)
        pts=[(32,top),(47,top+3),(65,top+15),(77,36),(79,48),(77,60),(65,bottom-15),(47,bottom-3),(32,bottom),(38,bottom-9),(54,bottom-18),(66,57),(70,48),(66,39),(54,top+18),(38,top+9)]
        p(pts,dark)
        f([(34,top+2),(46,top+5),(63,top+17),(73,36),(76,48),(70,48),(67,37),(60,top+19),(44,top+8)],mid)
        f([(34,bottom-2),(46,bottom-5),(63,bottom-17),(73,60),(76,48),(70,48),(67,59),(60,bottom-19),(44,bottom-8)],mid)
        l([(42,top+6),(61,top+19),(70,39)],light,2);l([(42,bottom-6),(61,bottom-19),(70,57)],light,2)
        p([(67,41),(78,41),(81,48),(78,55),(67,55),(64,48)],mid);emblem(72,48,6)
        for x,y in [(42,top+8),(60,top+21),(60,bottom-21),(42,bottom-8)]:
            if setid=='grove':emblem(x,y,5)
            else:
                p([(x-3,y+2),(x+6,y-6),(x+7,y),(x+3,y+6)],light);l([(x-1,y+2),(x+5,y-3)],mid)
        l([(15,48),(65,48)],dark,2);p([(14,48),(25,43),(25,53)],light)
    elif kind=='crossbow':
        p([(12,45),(64,45),(80,40),(86,45),(83,52),(66,57),(36,55),(29,73),(20,72),(24,55),(12,54)],dark)
        f([(16,47),(65,47),(78,44),(81,48),(65,52),(16,52)],mid)
        p([(60,43),(49,30),(31,18),(25,12),(37,14),(61,28),(73,43),(73,52),(61,68),(37,82),(25,84),(31,78),(49,65),(60,52)],mid)
        l([(29,16),(39,48),(29,80)],light);l([(33,19),(60,34),(66,44)],light,2);l([(33,77),(60,62),(66,52)],light,2)
        emblem(67,48,8);l([(13,48),(84,48)],gem,2);p([(88,48),(79,43),(79,53)],light)
    else:
        # pair of separately readable knuckle guards, with engraved claw or wrap panels
        for x,y in [(28,33),(65,61)]:
            p([(x-11,y-24),(x+7,y-24),(x+17,y-17),(x+19,y-4),(x+13,y+9),(x+11,y+23),(x-12,y+23),(x-16,y+10),(x-20,y-1),(x-17,y-12)],dark)
            p([(x-9,y-20),(x+6,y-20),(x+14,y-14),(x+15,y-4),(x+8,y+7),(x-9,y+7),(x-15,y-3),(x-12,y-13)],mid)
            if kind=='handWrap':
                for off in [-12,-5,2,10,16]:l([(x-12,y+off+2),(x+11,y+off-2)],light,3)
            elif kind=='leatherFist':
                l([(x-10,y-15),(x-3,y-18),(x+6,y-17),(x+11,y-12)],light,2)
                for dx in [-8,-1,6]:rect((x+dx,y-5,x+dx+3,y-2),light)
                emblem(x,y+4,6)
            else:
                for dx in [-9,-2,5]:
                    p([(x+dx,y-18),(x+dx+5,y-21),(x+dx+7,y-14),(x+dx+5,y-5),(x+dx,y-7)],light)
                emblem(x,y+4,7)
                if setid=='dragon':
                    for dx in [-9,-2,5]:p([(x+dx,y-18),(x+dx+4,y-26),(x+dx+5,y-17)],gem)
            p([(x-13,y+11),(x+12,y+11),(x+10,y+21),(x-11,y+21)],mid);l([(x-9,y+13),(x+9,y+13)],light,2);crystal(x,y+17,4)
    return im
atlas=Image.new('RGBA',(384,768)); rows=[]
for row,(job,setid,name,*colors) in enumerate(SETS):
    for col,(kit,label) in enumerate(TYPES[job]):
        img=icon(kit,colors,setid);atlas.alpha_composite(img,(col*96,row*96))
        rows.append(dict(id=f'{job}_{setid}_{kit}',job=job,set=setid,group=name,kit=kit,name=f'{name} {label}',label=label,slot='weapon',rect=[col*96,row*96,96,96],acquisition=None,stats=None))
atlas.save(OUT/'first-job-weapons.png',optimize=True)
(OUT/'weapons.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf8')
# readable overview; the atlas stays fully transparent.
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def ff(n):return ImageFont.truetype(font,n,index=1)
preview=Image.new('RGB',(1180,1370),'#101d22');g=ImageDraw.Draw(preview)
g.text((40,24),'LITTLE LEAF  /  1차 직업 전용 무기',font=ff(34),fill='#e9f1df')
g.text((42,77),'8개 세트 · 13개 무기 유형 · 26종',font=ff(20),fill='#a6cabb')
for row,(job,setid,name,*colors) in enumerate(SETS):
    y=125+row*151;g.rounded_rectangle((32,y,1148,y+140),radius=12,fill='#1b3038',outline='#38515a',width=2)
    g.rectangle((32,y+10,38,y+130),fill='#'+colors[1])
    g.text((56,y+25),{'warrior':'전사','mage':'마법사','archer':'궁수','fighter':'격투가'}[job],font=ff(19),fill='#'+colors[2])
    g.text((56,y+59),name,font=ff(25),fill='#f6ead2')
    for col,(kit,label) in enumerate(TYPES[job]):
        x=330+col*202;it=atlas.crop((col*96,row*96,(col+1)*96,(row+1)*96))
        preview.paste(it,(x+48,y+6),it);g.text((x+96,y+107),label,font=ff(17),fill='#e2eae4',anchor='mt')
preview.save(OUT/'First-job-weapons-preview.png',optimize=True)
assert len(rows)==26 and len({r['id'] for r in rows})==26
for r in rows:
    x,y,w,h=r['rect'];a=atlas.crop((x,y,x+w,y+h));assert a.getbbox() and a.getpixel((0,0))[3]==0
print('26 unique weapon designs; transparent tiles and metadata validated')
