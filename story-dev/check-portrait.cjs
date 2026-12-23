'use strict';
// Offline check for new dialogue art. A waist-up portrait may end at the bottom edge.
function inspectPortrait(alpha,width,height,cols=1,rows=1){
 if(![cols,rows].every(n=>Number.isInteger(n)&&n>0)||width%cols||height%rows)
  throw Error('그림을 지정한 열과 행으로 균등하게 나눌 수 없습니다.');
 const w=width/cols,h=height/rows;
 if(cols*rows>1&&w!==h)throw Error('대화창 시트의 각 칸은 정사각형이어야 합니다.');
 const errors=[],frames=[];
 for(let i=0;i<cols*rows;i++){
  const start=Math.floor(i/cols)*h*width+i%cols*w;
  let left=w,top=h,right=w;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(alpha[start+y*width+x]<32)continue;
   left=Math.min(left,x);top=Math.min(top,y);right=Math.min(right,w-1-x);
  }
  if(top===h)continue; // Some atlases have unused slots.
  frames.push({cell:i+1,left,top,right});
  for(const [side,gap,span] of [['왼쪽',left,w],['위쪽',top,h],['오른쪽',right,w]]){
   const min=Math.ceil(span*.02);
   if(gap<min)errors.push(`${i+1}번 칸 ${side} 여백 ${gap}px (최소 ${min}px)`);
  }
 }
 if(!frames.length)errors.push('보이는 인물이 없습니다.');
 return {frames,errors};
}
module.exports={inspectPortrait};

async function main([file,cols='1',rows='1']){
 if(!file)throw Error('사용법  node story-dev/check-portrait.cjs 그림파일 [열 수] [행 수]');
 const {data,info}=await require('sharp')(file).ensureAlpha().extractChannel('alpha').raw().toBuffer({resolveWithObject:true});
 const {frames,errors}=inspectPortrait(data,info.width,info.height,Number(cols),Number(rows));
 console.table(frames);
 if(errors.length)throw Error(errors.join('\n')+'\n모자와 양쪽 어깨선을 확인하세요. 끊긴 부분은 원본에서 복원하세요.');
}
if(require.main===module)main(process.argv.slice(2)).catch(error=>{
 console.error(error.message);process.exitCode=1;
});
