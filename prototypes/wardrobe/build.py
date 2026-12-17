import base64,json,pathlib
p=pathlib.Path('kit')
anchors=json.loads((p/'anchors.json').read_text())
allpoints=json.load(open('shoulders.json'))
points={k:[allpoints[k.split('/')[0]].pop(0) for _ in v] for k,v in anchors.items()}
assert not any(allpoints.values())
assets={str(f.relative_to(p)):'data:image/'+f.suffix[1:]+';base64,'+base64.b64encode(f.read_bytes()).decode() for f in [*p.glob('*/*.webp'),*p.glob('*/*.png'),*p.glob('*.png')] if not f.stem.endswith('-body')}
open('Adventurer-Wardrobe.html','w').write(open('view.tpl').read().replace('EQUIPJS',open('equip.js').read()).replace('RIGDATA',open('rig.json').read()).replace('ASSETDATA',json.dumps(assets)).replace('ANCHORDATA',json.dumps(anchors)).replace('SHOULDERS',json.dumps(points)))
