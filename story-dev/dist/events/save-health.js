'use strict';
// A failed write must never look like a successful checkpoint. Only a write for
// the same slot or its explicit deletion can clear its notice.
window.LeafSaveHealth=(()=>{
 const failures=new Set();
 let bar;
 function paint(){
  if(!failures.size){bar?.remove();bar=null;return}
  if(!bar){
   bar=document.createElement('div');
   bar.setAttribute('role','alert');
   bar.id='leaf-save-warning';
   bar.style.cssText='position:fixed;left:50%;top:8%;transform:translateX(-50%);max-width:min(85vw,580px);padding:10px 16px;background:#441f19;color:#fff3cd;border:2px solid #edba65;border-radius:8px;font:bold 15px/1.5 sans-serif;text-align:center;z-index:2147483646;pointer-events:none';
   document.body.append(bar);
  }
  bar.textContent=[...failures].map(i=>i+1).join(', ')+'번 슬롯 저장 실패 · 게임을 닫지 말고 저장 공간을 확인하세요. 다음 저장에 성공하면 이 안내가 사라집니다.';
 }
 return Object.freeze({
  failed(i){if(!Number.isInteger(i)||i<0||failures.has(i))return;failures.add(i);try{paint()}catch{}},
  recovered(i){if(!failures.delete(i))return;try{paint()}catch{}}
 });
})();
