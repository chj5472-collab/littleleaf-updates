'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const expected=require('./base.json');
function prepare(root,read=name=>fs.readFileSync(path.join(__dirname,name))){
 const files={};
 for(const [file,hash] of Object.entries(expected)){
  const bytes=fs.readFileSync(path.join(root,file));
  if(crypto.createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('v1.0.675 원본과 다른 파일입니다. '+file);
  files[file]=bytes.toString('utf8');
 }
 function patch(file,a,b){
  if(!Object.hasOwn(files,file)||!a||typeof a!=="string"||typeof b!=="string")throw Error("Invalid patch");
  if(files[file].split(a).length!==2)throw Error(file+' : '+a);
  files[file]=files[file].replace(a,()=>b);
 }
 files['audio.js']=files['audio.js'].replaceAll('little-leaf-audio','leaf-story-dev-audio');
 for(const rule of JSON.parse(read('rules.json').toString('utf8')))patch(...rule);
 for(const name of ['story.js','lab.js'])files[name]=read(name).toString('utf8');
 for(const [name,code] of Object.entries(files))if(name.endsWith('.js'))new (require('node:vm').Script)(code,{filename:name});
 return files;
}
module.exports=prepare;
if(require.main===module){
 const files=prepare(process.argv[2]);
 fs.mkdirSync(process.argv[3],{recursive:true});
 for(const [file,data] of Object.entries(files))fs.writeFileSync(path.join(process.argv[3],file),data);
}
