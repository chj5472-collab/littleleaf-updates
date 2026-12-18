'use strict';
// Run with Node from a checkout. Keep the same output when no source changed.
const fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'../../prototypes'), base='starter-wardrobe/';
const out=path.resolve(__dirname,'../dist/gear');
fs.mkdirSync(out,{recursive:true});
const bytes=name=>fs.readFileSync(path.join(root,name));
const read=name=>bytes(name).toString('utf8');
const tool=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const put=(name,body)=>fs.writeFileSync(path.join(out,name),body);
const literal=(s,find,replace)=>{
  if(s.split(find).length!==2) throw Error('Check prototype change: '+find);
  return s.replace(find,()=>replace);
};
const script=code=>'<script>\n'+code+'\n</script>';
const assetTable={};
function pack(group,paths) {
  let parts=[],offset=0,index=0;
  function flush(){
    if(parts.length)put(group+'-'+(index++)+'.bin',Buffer.concat(parts));
    parts=[];offset=0;
  }
  for (const [id,name] of paths) {
    const data=bytes(name);
    if (offset+data.length>2250000) flush();
    if (assetTable[id]) throw Error('Duplicate '+id);
    assetTable[id]=[group+'-'+index+'.bin',offset,data.length];
    parts.push(data);
    offset+=data.length;
  }
  flush();
}
// Exact image bytes. Both studios share the frames, separated into a few GitHub downloads.
const kit=name=>'wardrobe/kit/'+name;
const extra=['leaf.png','pauldron.png','helmet.png'].map(k=>[k,kit(k)]);
for (const sex of ['male','female']) {
  const common=[];
  for (const move of ['idle','walk','attack','punch','rock','jump','hit']) {
    for(const ending of ['.webp','-base.webp','-cloth.webp','-zones.png','-blue.webp','-red.webp']) {
      const id=sex+'/'+move+ending;
      (/-blue|-red/.test(id)?extra:common).push([id,kit(id)]);
    }
  }
  pack(sex,common);
}
pack('sets',extra);
pack('studio',['shop.webp','veranda.webp','motions.webp'].map(k=>[k,base+k]));
// Field and studio use the exact same joint data, masks, slot palettes and draw order.
// Inject the field loader and release full-size surfaces after each action.
let wear=read(base+'gear.js');
const start=wear.indexOf('async function load(path)'),end=wear.indexOf('let shop,camp,hunt,starting;');
if(start<0||end<=start)throw Error('Check wardrobe loader boundary');
wear=wear.slice(0,start)+wear.slice(end);
wear=literal(wear,'{ready,prepare,sprite,draw,drawStoryFrame,',
 '{discard(){sheets.clear();frames.clear()},ready,prepare,sprite,draw,drawStoryFrame,');
const fieldIndex=Object.fromEntries(Object.entries(assetTable).filter(([,entry])=>/^(male|female)-/.test(entry[0])));
put('field-kit.js',literal(literal(tool('field-loader.js'),'__FIELD_INDEX__',JSON.stringify(fieldIndex)),
 '__FIELD_SOURCE__',read(base+'poses.js')+'\n;\n'+wear));
const loader=kind=>literal(literal(tool('load.js'),'__INDEX__',JSON.stringify(assetTable)),'__PAGE__',JSON.stringify(kind));
const wrapped=(kind,code)=>script(loader(kind)+'\n'+code+'\n}).catch(showLoadError);');
let standard=read(base+'index.html');
standard=literal(standard,'<link rel="stylesheet" href="wardrobe.css">',
  '<style>'+literal(read(base+'wardrobe.css'),'url("veranda.webp")','none')+'</style>');
const scripts=[];
standard=standard.replace(/<script src="([.\w/-]+)"><\/script>/g,(_,src)=>{
  scripts.push(read(base+src));return '';
});
if(scripts.length!==7)throw Error('Check equipment dependencies');
scripts[scripts.length-1]=literal(scripts.at(-1),'if(active&&state.running','if(!window.studioHidden&&active&&state.running');
// Publish the agreed interface without installing a game-side listener or creating a character.
const core=literal(scripts[1],'{...contract(false),agreement:contract(true)}','contract(false)');
put('model.js',core+'\n;\n'+scripts[3]);
scripts[1]=scripts[3]='';
const starter=literal(standard,'</body>','<script src="hat-fit.js"></script><script src="model.js"></script>'+wrapped('studio',scripts.join('\n;\n')+'\n'+tool('starter-export.js'))+'</body>');
put('starter.html',starter);
let sets=read('wardrobe/view.tpl');
// wardrobe/build.py splits each 42-point shoulder list using the canonical anchor order.
const raw=JSON.parse(read('wardrobe/shoulders.json')),points={};
for (const [pose,anchors] of Object.entries(JSON.parse(read(kit('anchors.json'))))) {
  points[pose]=raw[pose.split('/')[0]].splice(0,anchors.length);
  if(points[pose].length!==anchors.length)throw Error('Missing shoulder anchors for '+pose);
}
if(Object.values(raw).some(arr=>arr.length))throw Error('Unused shoulder anchors');
sets=literal(sets,'SHOULDERS',JSON.stringify(points));
for (const [tag,source] of [['ANCHORDATA',kit('anchors.json')],
  ['EQUIPJS','wardrobe/equip.js'],['RIGDATA','wardrobe/rig.json']]) sets=literal(sets,tag,read(source).trim());
sets=literal(sets,'ASSETDATA','window.LeafPack');
const [html,scriptPart]=sets.split('<script>');
let body=scriptPart.split('</script>')[0];
body=literal(body,'function tick(now){','function tick(now){\n if(window.studioHidden){requestAnimationFrame(tick);return}');
body=literal(body,'const k=sex+\'/\'+motion,N=',"const k=sex+'/'+motion;trimImages(k);const N=");
put('sets.html',html+wrapped('sets',body+'\n'+tool('sets-export.js'))+'</html>');
put('ui.html',bytes('LittleLeaf-UI.html'));
put('hunt.webp',bytes(base+'hunt.webp'));
put('camp.png',bytes(base+'camp.png'));
put('camp-atlas.webp',bytes(base+'camp-atlas.webp'));
put('village.webp',bytes(base+'shop.webp'));
const obsolete=fs.readdirSync(out).filter(x=>x.endsWith('.bin')&&!Object.values(assetTable).some(([name])=>name===x));
if(obsolete.length)throw Error('Remove unused bundles after review: '+obsolete.join(', '));
console.log('Packed',Object.keys(assetTable).length,'images for two wardrobe previews.');
