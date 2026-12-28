'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {_electron}=require(path.resolve('node_modules/playwright-core'));
async function main(){
 const name='LittleLeaf-Setup-2.0.0-x64.exe',installer='release/'+name,feed=fs.readFileSync('release/latest.yml','utf8');
 const digest=crypto.createHash('sha512');
 for await(const chunk of fs.createReadStream(installer))digest.update(chunk);
 assert(feed.includes(digest.digest('base64'))&&feed.includes(name)&&fs.statSync(installer+'.blockmap').size);
 console.log('Verified NSIS, blockmap and SHA512',fs.statSync(installer).size);
 const app=await _electron.launch({executablePath:path.resolve(process.argv[2]||'release/win-unpacked/LittleLeaf.exe'),env:{...process.env,LITTLELEAF_OFFLINE:'1'}});
 try{
 const page=await app.firstWindow(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,450))});
 page.setDefaultTimeout(15000);
 await page.waitForFunction(()=>typeof startAdventure==='function'&&typeof Story!=='undefined');
 await page.keyboard.press('F8');
 await page.waitForTimeout(500);
 assert.equal(await page.locator('#lab-box,#lab-badge,script[src$="lab.js"]').count(),0);
 await app.evaluate(({BrowserWindow})=>{const win=BrowserWindow.getAllWindows()[0];win.show();win.focus()});
 const screen=()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFullScreen());
 console.log('window',await screen(),await page.evaluate(()=>typeof window.leafFullscreen));
 for(const on of [true,false]){
   await page.keyboard.press('F11');await page.waitForTimeout(1250);
   console.log('F11',await screen());assert.equal(await screen(),on);
 }
 await page.click('#titleStart');await page.click('text=새로 만들기');
 await page.locator('#newCharacterName').fill('온새미');await page.click('text=여성 모험가');await page.click('#createCharacter');
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('dialog[open] video')).some(v=>v.currentTime>=10&&v.videoWidth>0),null,{timeout:45000});
 console.log('opening decoded, Enter unlocked');
 await page.keyboard.press('Enter');
 await page.waitForFunction(()=>started&&!window.leafLoading,null,{timeout:45000});
 console.log('Candidate',await page.title(),await page.evaluate(()=>[started,custom.name,p.level,MAPS[p.map].storyId]));
 assert(await page.evaluate(()=>started&&custom.name==='온새미'&&p.level===1));
 assert.deepEqual(errors,[]);
 }finally{await app.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
