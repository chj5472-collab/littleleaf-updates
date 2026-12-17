const assert = require('node:assert/strict');
module.exports = async function checkOpening(page,gender,watchEnd=false){
  const film=page.locator('#leafOpening video');
  await page.waitForFunction(()=>document.querySelector('#leafOpening video')?.currentTime>0);
  assert.equal(await film.getAttribute('src'),'assets/opening/'+gender+'.mp4');
  assert.equal(await film.evaluate(v=>v.videoWidth),1920);
  assert.equal(await page.evaluate(()=>started),false);
  const skip=page.locator('#leafOpening button');
  assert.equal(await skip.isVisible(),false);
  await page.keyboard.press('Enter');
  assert.ok(await film.isVisible());
  if(watchEnd)await film.evaluate(v=>{
    window.openingPlaybackEnded=false;
    v.addEventListener('ended',()=>{window.openingPlaybackEnded=true;},{once:true});
  });
  await skip.waitFor({state:'visible'});
  assert.ok(await film.evaluate(v=>v.currentTime>=10));
  if(watchEnd)await page.waitForFunction(()=>window.openingPlaybackEnded===true,null,{timeout:85000});
  else await page.keyboard.press('Enter');
  await film.waitFor({state:'detached'});
  await page.waitForFunction(()=>started&&!window.leafLoading);
  console.log('PASS new character opening',gender,watchEnd?'ended':'skipped');
};
