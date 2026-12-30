'use strict';
// A browser opened via file:// cannot fetch the wardrobe masks. In the
// installed game Electron serves these assets using the leaf:// protocol.
const path=require('node:path'),fs=require('node:fs');
module.exports=async function openGame(root=process.env.GAME){
 if(!root)throw Error('Set GAME to the assembled development runtime');
 root=path.resolve(root);
 const mime={'.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg','.bin':'application/octet-stream','.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.mp4':'video/mp4','.json':'application/json'};
 const server=require('node:http').createServer((req,res)=>{
  let file;
  try{file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname))}
  catch{res.writeHead(400).end();return}
  if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404).end();return}
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
 });
 await new Promise((resolve,reject)=>{server.on('error',reject);server.listen(0,'127.0.0.1',resolve)});
 server.unref();
 return {url:'http://127.0.0.1:'+server.address().port+'/index.html',close:()=>server.close()};
};
