// The original HTML uses inline handlers for the three complete looks.
window.choose=choose;
let cachedPose;
function trimImages(key) {
  if(cachedPose===key)return;
  cachedPose=key;
  for(const path of Object.keys(cache)) if(path.includes('/')&&!path.startsWith(key+'.')&&!path.startsWith(key+'-')) delete cache[path];
}
window.makeLeafOutfit=async function(gender,copy) {
  if(topID==='parts') throw Error('상의만 보기에서는 필드 미리보기를 사용할 수 없어요.');
  if(topID==='standard' && weapon==='basic' && !Object.values(gear).some(Boolean))return false;
  const savedMark=mark;
  const heights={idle:[338,334],walk:[333,330],attack:[310,310],jump:[317,307],rock:[324,322],punch:[333,332],hit:[206,206]};
  const surface=document.createElement('canvas');
  surface.width=600;surface.height=560;
  const g=surface.getContext('2d');
  mark=false;
  window.studioHidden=true;
  try {
    for(const move of Object.keys(heights)){
      const key=gender+'/'+move;
      trimImages(key);
      const images=[img(key+(weapon==='leaf'?'-base':'')+'.webp'),img(key+'-zones.png')];
      if(topID!=='standard')images.push(img(key+'-'+topID+'.webp'));
      if(topID==='blue')images.push(img('pauldron.png'));
      if(gear.helmet)images.push(img('helmet.png'));
      if(weapon==='leaf')images.push(blade);
      await Promise.all(images.map(image=>image.decode()));
      shades.clear(); // Never bake an intermediate frame from a partially decoded mask.
      for(let k=0;k<map[key].length;k++) {
        g.clearRect(0,0,surface.width,surface.height);
        draw(g,key,k,300,495,1,true,1);
        await copy(move,k,heights[move][+(gender==='female')],surface,300,495);
      }
    }
    return true;
  } finally {mark=savedMark;window.studioHidden=false}
};
