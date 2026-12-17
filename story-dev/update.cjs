'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const prepare=require('./patch.cjs');
const origin='https://api.github.com/repos/chj5472-collab/littleleaf-updates/';
const endpoint='contents/story-dev?ref=feature%2Fstory-renewal';
const core=['story.js','lab.js','rules.json'];
const hash=data=>crypto.createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
const valid=sha=>typeof sha==='string'&&/^[a-f0-9]{40}$/.test(sha);
const safe=name=>typeof name==='string'&&name.length<240&&name.split('/').every(x=>/^[\p{L}\p{N}_-][\p{L}\p{N}_. -]*$/u.test(x)&&!/[. ]$/.test(x));
function validate(rows){
 if(!Array.isArray(rows)||rows.length>10000)throw Error('Invalid file list');
 const seen=new Set();
 for(const {name,sha} of rows){
  if(!valid(sha)||!safe(name)||seen.has(name.toLowerCase()))throw Error('Invalid entry');
  seen.add(name.toLowerCase());
 }
 for(const k of core)if(!rows.some(x=>x.name===k))throw Error('Incomplete build');
 return rows;
}
async function github(url,raw=false){
 const response=await fetch(origin+url,{signal:AbortSignal.timeout(raw?30000:9000),redirect:'error',
 headers:{'User-Agent':'LittleLeaf-Story-Dev','Accept':raw?'application/vnd.github.raw+json':'application/vnd.github+json','Cache-Control':'no-cache'}});
 if(!response.ok)throw Error('GitHub '+response.status);
 if(!raw)return response.json();
 if(Number(response.headers.get('content-length'))>104857600)throw Error('File too large');
 return Buffer.from(await response.arrayBuffer());
}
async function latest(get){
 const list=await get(endpoint);
 const rows=core.map(name=>({name,sha:list.find(x=>x.name===name&&x.type==='file')?.sha}));
 const dir=list.find(x=>x.name==='dist');
 if(dir){
  if(dir.type!=='dir'||!valid(dir.sha))throw Error('Invalid asset folder');
  const tree=await get('git/trees/'+dir.sha+'?recursive=1');
  if(tree.truncated||tree.sha!==dir.sha)throw Error('Incomplete asset tree');
  for(const x of tree.tree){
   if(x.type==='tree')continue;
   if(x.type!=='blob'||!/^100(644|755)$/.test(x.mode)||core.includes(x.path)||Object.hasOwn(require('./base.json'),x.path))throw Error('Invalid asset');
   rows.push({name:x.path,sha:x.sha});
  }
 }
 return validate(rows);
}
function atomic(file,bytes){
 const tmp=file+'.'+crypto.randomUUID()+'.tmp';
 try{fs.writeFileSync(tmp,bytes,{flag:'wx'});fs.renameSync(tmp,file)}
 finally{fs.rmSync(tmp,{force:true})}
}
function create(root,cache,get=github){
 fs.mkdirSync(cache,{recursive:true});
 const pointer=path.join(cache,'current.json');
 const bundled=core.map(name=>({name,sha:hash(fs.readFileSync(path.join(__dirname,name)))}));
 const location=({name,sha})=>bundled.some(x=>x.name===name&&x.sha===sha)?path.join(__dirname,name):
  path.join(cache,sha+(/\.[a-z0-9]{1,12}$/i.exec(name)?.[0]||'.bin'));
 function intact(x){try{return hash(fs.readFileSync(location(x)))===x.sha}catch{return false}}
 function open(rows){
  validate(rows);
  const paths=new Map();
  for(const x of rows){
   if(!intact(x))throw Error('File check failed: '+x.name);
   paths.set(x.name,location(x));
  }
  const files=prepare(root,n=>fs.readFileSync(paths.get(n)));
  for(const name of core)paths.delete(name);
  for(const [name,file] of paths)if(/\.js$/i.test(name))new (require('node:vm').Script)(fs.readFileSync(file,'utf8'),{filename:name});
  const id=hash(Buffer.from(JSON.stringify(rows))).slice(0,8);
  return {id,files,paths,rows};
 }
 function local(){
  try{return open(JSON.parse(fs.readFileSync(pointer,'utf8')))}catch{return open(bundled)}
 }
 async function check(progress=()=>{}){
  const rows=await latest(get);
  const missing=rows.filter(x=>!intact(x));
  let i=0;
  for(const x of missing){
   progress(++i,missing.length);
   const bytes=await get('git/blobs/'+x.sha,true);
   if(hash(bytes)!==x.sha)throw Error('Download check failed: '+x.name);
   atomic(location(x),bytes);
  }
  return open(rows);
 }
 function commit(build){
  atomic(pointer,JSON.stringify(build.rows));
  const keep=new Set(build.rows.map(x=>path.basename(location(x))));
  for(const f of fs.readdirSync(cache)){
   if(/^[a-f0-9]{40}\.[a-z0-9]{1,12}$/i.test(f)&&!keep.has(f)){
    try{fs.unlinkSync(path.join(cache,f))}catch{}
   }
  }
 }
 return {local,check,commit};
}
module.exports={create,hash,endpoint};
