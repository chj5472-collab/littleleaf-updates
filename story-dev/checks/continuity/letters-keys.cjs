'use strict';
// Fixed recorded keyboard walks independent of the hint solver.
const walks=[["RXDLXXDXXXRX","XXXRXXRXDLXDLXXRXXX","XRXXXRXXDLLXRRXDLLXXXRXXRX"],
 ["XRRRX","XRRXRX","XRXRXRRRX"],
 ["DRDRU","UUURDDDDRUU","DDDDRDDRD"],
 ["XDRXUXDLXURRXDX","RRXDLXUXDRRXUXDLLLXUXDRRX","RXRRRXLXDRXULLXDRXLLLXRRXULLXDRX"],
 ["XRXRX","XRXXX","RXXXXRX"],
 ["DRUDL","DLRDR","DRURUR"]];
const keys={R:'ArrowRight',D:'ArrowDown',U:'ArrowUp',L:'ArrowLeft',X:'Space'};
const route=(chapter,desk)=>walks[chapter][desk];
async function play(page,chapter,desk,skip=0){
 const scene=page.locator('#ll-episode');
 for(const k of route(chapter,desk).slice(skip))await page.keyboard.press(keys[k],{delay:25});
 if(await scene.getAttribute('data-won')!=='true')
  throw Error('Unfinished resident request '+chapter+'/'+desk+' '+await scene.innerText());
 await page.keyboard.press('Space',{delay:30});
 await scene.waitFor({state:'detached'});
}
module.exports={keys,route,play};
