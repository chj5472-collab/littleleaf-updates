const d=require('./frames.json'),{PNG}=require('pngjs'),{createCanvas,ImageData}=require('@napi-rs/canvas'),fs=require('fs')
function decode(str){let {data,width,height}=PNG.sync.read(Buffer.from(str,'base64'));let a=createCanvas(width,height);a.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data),width,height),0,0);return a}
module.exports={decode}
