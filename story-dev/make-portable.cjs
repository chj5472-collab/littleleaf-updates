'use strict';
// node make-portable.cjs <verified Windows runtime + resources/dist> <new folder> [local media staging]
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {hash}=require('./update.cjs');
const [src,dir,media]=process.argv.slice(2).map(p=>path.resolve(p));
if(!src||!dir||fs.existsSync(dir))throw Error('Specify the Windows runtime and a fresh destination');
const app=path.join(dir,'resources','app'),base=path.join(dir,'resources','dist');
function copy(from,to){fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL)}
function tree(from,to,filter=()=>true,sub=''){
 for(const e of fs.readdirSync(from,{withFileTypes:true})){
  const orig=path.join(from,e.name),dest=path.join(to,e.name),key=sub+e.name;
  if(e.isDirectory())tree(orig,dest,filter,key+'/');
  else if(e.isFile()&&filter(key))copy(orig,dest);
 }
}
require('./patch.cjs')(path.join(src,'resources','dist'),n=>fs.readFileSync(path.join(__dirname,n)));
for(const name of fs.readdirSync(src))if(name==='LittleLeaf.exe'||/\.(pak|dll|dat|bin|json)$/.test(name)||name.startsWith('LICENSE'))copy(path.join(src,name),path.join(dir,name));
if(fs.readFileSync(path.join(dir,'LittleLeaf.exe')).readUInt16LE()!==0x5a4d)throw Error('Invalid executable');
tree(path.join(src,'locales'),path.join(dir,'locales'));
tree(path.join(src,'resources','dist'),base);
for(const name of ['base.json','asset-path.cjs','update.cjs','fullscreen.cjs','patch.cjs','package.json','story.js','lab.js','rules.json'])copy(path.join(__dirname,name),path.join(app,name));
const main=fs.readFileSync(path.join(__dirname,'main.cjs'),'utf8').replace("path.join(process.env.LITTLELEAF_SOURCE_DIR, 'resources','dist')","path.resolve(__dirname,'..','dist')");
if(main.includes('process.env.LITTLELEAF_SOURCE_DIR'))throw Error('Runtime path not portable');
new vm.Script(main);fs.writeFileSync(path.join(app,'main.cjs'),main);
const dist=path.join(app,'dist'),special=p=>p.startsWith('assets/opening/')||/^assets\/story\/caldeon\/LittleLeaf-Four-Seasons-(Male|Female)\.mp4$/.test(p);
tree(path.join(__dirname,'dist'),dist,p=>!media||!special(p));
if(media)tree(media,dist,special);
const rows=[];
function add(name){const b=fs.readFileSync(path.join(rows.length<3?app:dist,name));if(!b.length)throw Error('Empty asset '+name);rows.push({name,sha:hash(b)})}
for(const name of ['story.js','lab.js','rules.json'])add(name);
for(const name of fs.readdirSync(dist,{recursive:true}).sort((a,b)=>Buffer.compare(Buffer.from(a.split(path.sep).join('/')),Buffer.from(b.split(path.sep).join('/')))))if(fs.statSync(path.join(dist,name)).isFile())add(name.split(path.sep).join('/'));
fs.writeFileSync(path.join(app,'snapshot.json'),JSON.stringify(rows));
const cache=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'leaf-check-'));
try{
 const test=require(path.join(app,'update.cjs')).create(base,cache).local();
 if(test.paths.size+3!==rows.length)throw Error('Incomplete game');
 for(const [file,code] of Object.entries(test.files))if(file.endsWith('.js'))new vm.Script(code,{filename:file});
 console.log('Portable snapshot',test.id,rows.length);
}finally{fs.rmSync(cache,{recursive:true,force:true})}
fs.writeFileSync(path.join(dir,'Offline.cmd'),'@echo off\r\nsetlocal\r\nset "LITTLELEAF_OFFLINE=1"\r\nstart "" "%~dp0LittleLeaf.exe"\r\n');

