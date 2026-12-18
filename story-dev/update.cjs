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
async function retry(run){
 for(let attempt=0;;attempt++){
  try{return await run()}
  catch(err){
   if(attempt||!(err.name==='TimeoutError'||err instanceof TypeError||err.status>=500))throw err;
   await new Promise(resolve=>setTimeout(resolve,450));
  }
 }
}
async function github(url,raw=false,file){
 if(raw&&file){
  const relative=(core.includes(file.name)?'':'dist/')+file.name.split('/').map(encodeURIComponent).join('/');
  const source='https://raw.githubusercontent.com/chj5472-collab/littleleaf-updates/refs/heads/feature/story-renewal/story-dev/';
  try{
   const res=await retry(()=>fetch(source+relative+'?blob='+file.sha,{signal:AbortSignal.timeout(30000),redirect:'error',headers:{'Cache-Control':'no-cache'}}));
   if(res.ok&&Number(res.headers.get('content-length'))<=104857600){
    const bytes=Buffer.from(await res.arrayBuffer());
    if(hash(bytes)===file.sha)return bytes;
   }
  }catch{}
  // A concurrent push or an outdated CDN edge can return a different revision.
 }

 const response=await fetch(origin+url,{signal:AbortSignal.timeout(raw?30000:9000),redirect:'error',
 headers:{'User-Agent':'LittleLeaf-Story-Dev','Accept':raw?'application/vnd.github.raw+json':'application/vnd.github+json','Cache-Control':'no-cache'}});
 if(!response.ok){
  const reset=response.headers.get('x-ratelimit-reset');
  const limited=response.headers.get('x-ratelimit-remaining')==='0';
  const err=Error('GitHub '+response.status+(limited?' rate limit':'')+(limited&&reset?' reset '+reset:''));
  err.status=response.status;err.retry=limited?Number(reset)*1000:0;
  throw err;
 }
 if(!raw)return response.json();
 if(Number(response.headers.get('content-length'))>104857600)throw Error('File too large');
 return Buffer.from(await response.arrayBuffer());
}
const online=url=>retry(()=>github(url));
async function latest(get,cache){
 const list=await get(endpoint);
 if(get===online&&!list.some(x=>x.name==='dist'))throw Error('Missing dist');
 const rows=core.map(name=>({name,sha:list.find(x=>x.name===name&&x.type==='file')?.sha}));
 const dir=list.find(x=>x.name==='dist');
 if(dir){
  if(dir.type!=='dir'||!valid(dir.sha))throw Error('Invalid asset folder');
  // The immutable tree only needs fetching once per asset revision.
  const index=path.join(cache,'dist-tree.json');
  let tree;
  try{
   const saved=JSON.parse(fs.readFileSync(index,'utf8'));
   if(saved.digest===hash(Buffer.from(JSON.stringify(saved.tree))))tree=saved.tree;
  }catch{}
  const reuse=tree?.sha===dir.sha && !tree.truncated && Array.isArray(tree.tree);
  if(!reuse)tree=await get('git/trees/'+dir.sha+'?recursive=1');
  if(tree.truncated||tree.sha!==dir.sha)throw Error('Incomplete asset tree');
  for(const x of tree.tree){
   if(x.type==='tree')continue;
   if(x.type!=='blob'||!/^100(644|755)$/.test(x.mode)||core.includes(x.path)||Object.hasOwn(require('./base.json'),x.path))throw Error('Invalid asset');
   rows.push({name:x.path,sha:x.sha});
  }
  validate(rows);
  if(!reuse)atomic(index,JSON.stringify({tree,digest:hash(Buffer.from(JSON.stringify(tree)))}));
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
 const manifest=path.join(__dirname,'snapshot.json');
 const bundled=fs.existsSync(manifest)?validate(JSON.parse(fs.readFileSync(manifest,'utf8'))):core.map(name=>({name,sha:hash(fs.readFileSync(path.join(__dirname,name)))}));
 const tag=hash(Buffer.from(JSON.stringify(bundled))).slice(0,8);
 const pointer=path.join(cache,'current-'+tag+'.json');
 const location=({name,sha})=>bundled.some(x=>x.name===name&&x.sha===sha)?path.join(__dirname,core.includes(name)?'':'dist',name):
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
  const rows=await latest(get===github?online:get,cache);
  const missing=rows.filter(x=>!intact(x));
  let i=0;
  for(const x of missing){
   progress(++i,missing.length);
   const bytes=await retry(()=>get('git/blobs/'+x.sha,true,x));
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
 return {local,check,commit,tag};
}
module.exports={create,hash,endpoint};
