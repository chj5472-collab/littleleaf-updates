'use strict';
// Input sequences for a straight playthrough, grouped by visible chapter step.
// Use the alternate pass to exercise the other trail and story responses.
function route(chapter,secondHome,lower=false){
 return [
  ['RXLX','RULXRRXLDLX','RUXLXRDLX'],
  ['UXLUX','DRU','RUULXRDRRDXUURRX'],
  ['XRXRXDDX','XRXRXLXXRRXRX',lower?'DXRXRXRX':'UXRRXRX'],
  ['XRXRX','XLXUXLDDX','UDXUX'],
  ['XRXLLXDRXRXLLX','RXUXDXUX',(secondHome?'D':'')+'XRRXXX'],
  ['RXXRXRRX','RDXR'+(lower?'D':'U')+'XRRX','RXXRRDRX','RRRX']
 ][chapter];
}
const keys={R:'ArrowRight',D:'ArrowDown',U:'ArrowUp',L:'ArrowLeft',X:'Space'};
async function play(page,chapter,previous,delay=265){
 const scene=page.locator('#ll-episode');
 const routes=route(chapter,previous!==1,chapter%2===1);
 for(let i=0;i<=routes.length;i++){
  const stage=await scene.getAttribute('data-step');
  if(await scene.getAttribute('data-won')==='true'){
   await page.keyboard.press('Space');return;
  }
  const actions=routes[+stage];
  if(!actions)throw Error('Missing stage '+chapter+'/'+stage);
  for(const k of actions){
   await page.keyboard.press(keys[k],{delay:45});
   await page.waitForTimeout(delay);
  }
  if(await scene.getAttribute('data-step')===stage&&await scene.getAttribute('data-won')!=='true')
   throw Error('Check investigation '+chapter+'/'+stage+' at '+await scene.locator('.ep-details').innerText());
 }
 throw Error('Check investigation endpoint');
}
module.exports={route,keys,play};
