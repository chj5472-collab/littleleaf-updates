'use strict';
const fs=require('node:fs'),path=require('node:path');
const {hash}=require('./update.cjs');
const rows=[];
function add(name,file){rows.push({name,sha:hash(fs.readFileSync(file))})}
function walk(relative){
 const folder=path.join(__dirname,'dist',relative);
 for(const entry of fs.readdirSync(folder,{withFileTypes:true})){
  const name=relative+entry.name;
  if(entry.isDirectory())walk(name+'/');
  else if(entry.isFile())add(name,path.join(folder,entry.name));
  else throw Error('Unexpected file: '+name);
 }
}
for(const name of ['story.js','lab.js','rules.json'])add(name,path.join(__dirname,name));
walk('');
// Match Git's recursive tree order, including a file and folder with the same stem.
rows.push(...rows.splice(3).sort((a,b)=>Buffer.compare(Buffer.from(a.name),Buffer.from(b.name))));
fs.writeFileSync(path.join(__dirname,'snapshot.json'),JSON.stringify(rows));
console.log('Packaged',rows.length,'files',hash(Buffer.from(JSON.stringify(rows))).slice(0,8));
