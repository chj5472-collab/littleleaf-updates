// Build the runtime texture strip from the approved 1731x909 design board.
const {loadImage,createCanvas}=require('@napi-rs/canvas'),fs=require('fs');
const hats=[
 [82,79,145,95,160,158,[[83,128],[123,175],[153,154],[190,139],[219,139],[229,80]]],
 [440,85,150,125,511,161,[[439,219],[460,218],[481,187],[512,164],[542,147],[592,155],[592,85]]],
 [752,65,182,126,842,163,[[752,183],[817,190],[821,170],[863,151],[933,160],[933,64]]],
 [1147,108,116,78,1210,163,[[1147,178],[1183,175],[1210,159],[1245,166],[1265,164],[1265,112],[1228,112],[1216,140],[1185,143],[1147,122]]],
 [1486,92,123,86,1555,160,[[1486,165],[1537,174],[1563,152],[1585,165],[1609,164],[1609,124],[1595,124],[1570,132],[1558,130],[1550,140],[1486,95]]]
];
(async()=>{
 const input=process.argv[2]||'art-source/story/gear/warrior/sets-board.svg';const img=await loadImage(input.endsWith('.svg')?Buffer.from(fs.readFileSync(input,'utf8').split('base64,')[1].split(String.fromCharCode(34))[0],'base64'):input);if(img.width!==1731||img.height!==909)throw Error('source');
 const c=createCanvas(1000,224),g=c.getContext('2d');
 hats.forEach(([x,y,w,h,px,py,pts],i)=>{
  g.save();g.translate(i*200+91-px,99-py);g.beginPath();g.moveTo(x,y);pts.forEach(a=>g.lineTo(...a));g.closePath();g.clip();
  g.drawImage(img,x,y,w,h,x,y,w,h);g.restore();
  const sx=[233,581,924,1269,1619][i];
  g.drawImage(img,sx-21,245,42,72,i*200+65,150,42,72);
  g.drawImage(img,[128,473,822,1169,1517][i],213,44,37,i*200+8,159,44,37);
 });
 const d=g.getImageData(0,0,c.width,c.height);
 const todo=Array.from({length:1000},(_,i)=>i);while(todo.length){const k=todo.pop(),j=k*4;if(k<0||k>=148000||d.data[j+3]===1)continue;if(d.data[j+3]===0||(d.data[j]>220&&d.data[j+1]>212&&d.data[j+2]>188)){d.data[j+3]=1;todo.push(k-1,k+1,k-1000,k+1000)}}for(let i=3;i<d.data.length;i+=4)if(d.data[i]===1)d.data[i]=0;
 g.putImageData(d,0,0);
 fs.writeFileSync('strip.webp',c.toBuffer('image/webp',96));
})();