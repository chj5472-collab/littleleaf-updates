// Inlined by pack.cjs. Resolve image URLs inside this document only.
'use strict';
const page=__PAGE__, table=__INDEX__;
const note=document.createElement('div');
note.textContent='장비 그림을 준비하고 있어요…';
note.setAttribute('role','status');
note.style.cssText='position:fixed;z-index:999;inset:0;display:grid;place-content:center;background:#122e26;color:#ffe8af;font:600 16px system-ui';
document.body.append(note);
function showLoadError(error) {
  console.error(error);
  note.textContent='장비 그림을 불러오지 못했어요. 창을 닫고 다시 열어 주세요.';
  document.body.append(note);
}
async function loadImages() {
  const urls={}, groups=new Map();
  for(const [id,[name,start,size]] of Object.entries(table)){
    if(name.startsWith(page==='sets'?'studio-':'sets-')) continue;
    if(!groups.has(name)) groups.set(name,[]);
    groups.get(name).push({id,start,size});
  }
  for (const [name,images] of groups){
    const response=await fetch(name);
    if(!response.ok) throw Error(name+' '+response.status);
    const pack=await response.blob();
    for (const {id,start,size} of images) {
      if (start+size>pack.size) throw Error('Incomplete image '+id);
      const url=URL.createObjectURL(pack.slice(start,start+size,id.endsWith('.png')?'image/png':'image/webp'));
      urls[id]=url;
      if(id.includes('/'))urls['../wardrobe/kit/'+id]=url;
    }
  }
  window.LeafPack=urls;
  if (page==='studio') document.documentElement.style.setProperty('--stage','url("'+urls['veranda.webp']+'")');
  note.remove();
}
loadImages().then(()=>{

