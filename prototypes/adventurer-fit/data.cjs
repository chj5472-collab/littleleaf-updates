const fs=require('node:fs'),{loadImage,createCanvas}=require('@napi-rs/canvas')
const read=name=>fs.readFileSync(__dirname+'/../../story-dev/dist/'+name)
const kit=read('gear/field-kit.js').toString()
const json=key=>JSON.parse(kit.split(key)[1].split('\n')[0].replace(/;$/,''))
const rig=json('window.LeafPoses='),idx=json('const index=')
const moves={idle:6,walk:6,attack:7,punch:6,rock:6,jump:7,hit:4}
let cache={}
async function load(id){
const [name,start,size]=idx[id];return loadImage((cache[name]??=read('gear/'+name)).subarray(start,start+size))
}
module.exports={load,rig,read,moves,createCanvas,loadImage}
