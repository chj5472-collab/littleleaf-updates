// Export a visual snapshot of the selected outfit, never the lab's inventory or numbers.
window.makeLeafOutfit=async function(sex,copy) {
  if (document.querySelector('dialog[open]')) throw Error('실험실에서 남녀 착용 모습 보기를 누른 뒤 다시 시도하세요.');
  const scene=document.getElementById('scene'),G=window.LeafGear;
  const mask=Number(scene.dataset.gear), weaponVisible=scene.dataset.weaponVisible!=='false';
  if(!scene.dataset.pose || !Number.isInteger(mask)) throw Error('장비 준비가 끝나면 다시 눌러 주세요.');
  if(!mask && weaponVisible) return false;
  const saved=scene.dataset.pose.split('-')[0];
  window.studioHidden=true;
  try {
    for (const motion of G.motions) {
      await G.prepare(sex,motion.id);
      for (let k=0;k<motion.n;k++){
        const image=G.sprite(sex,motion.id,k,mask,{weaponVisible});
        if(!image) throw Error('모션을 준비하지 못했어요.');
        await copy(motion.id,k,motion[sex],image,280,472);
      }
    }
    return true;
  } finally {
    if (window.frameElement) {
      await Promise.all(['male','female'].map(id=>G.prepare(id,saved)));
      window.studioHidden=false;
    }
  }
};
