'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');

function dimensions(file){
 const b=fs.readFileSync(file);
 if(b.length>=24&&b.toString('hex',0,8)==='89504e470d0a1a0a'&&b.toString('ascii',12,16)==='IHDR')
  return [b.readUInt32BE(16),b.readUInt32BE(20)];
 if(b.length>=30&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){
  switch(b.toString('ascii',12,16)){
   case 'VP8 ': return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
   case 'VP8X': return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];
   case 'VP8L': {
    const bits=b.readUInt32LE(21);
    return [(bits&16383)+1,((bits>>>14)&16383)+1];
   }
  }
 }
 throw Error('PNG 또는 WebP 크기를 읽을 수 없음 '+file);
}
function check([w,h],dw,dh,region=[]){
 assert(region.length===0||region.length===4,'원본 영역은 x y 폭 높이 순서로 입력');
 const [x,y,sw,sh]=region.length?region:[0,0,w,h];
 assert([w,h,dw,dh,x,y,sw,sh].every(Number.isSafeInteger)&&Math.min(w,h,dw,dh,sw,sh)>0,'크기 또는 좌표 오류');
 assert(x>=0&&y>=0&&x+sw<=w&&y+sh<=h,'원본 영역 이탈');
 const sizes=sw+'×'+sh+' → '+dw+'×'+dh;
 assert(dw<=sw&&dh<=sh,'확대 감지 '+sizes);
 // Allow at most one pixel of rounding on the shorter output axis.
 assert(Math.abs(sw*dh-sh*dw)<=Math.max(sw,sh),'비율 왜곡 '+sizes);
 return sizes;
}
if(require.main===module){
 const [file,...args]=process.argv.slice(2);
 try{
  assert(file&&(args.length===2||args.length===6),'사용법: node check-map.cjs 파일 표시폭 표시높이 [x y 원본폭 원본높이]');
  const [w,h,...region]=args.map(Number);
  console.log(file,check(dimensions(file),w,h,region));
 }catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={dimensions,check};
