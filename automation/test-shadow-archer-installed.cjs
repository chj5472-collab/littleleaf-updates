'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright-core');

async function verify(executablePath) {
 const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'littleleaf-shadow-'));
 let app;
 try {
  app = await _electron.launch({executablePath, env:{...process.env, LITTLELEAF_TEST_PROFILE:profile}});
  const page = await app.firstWindow();
  await page.locator('#titleStart').click();
  await page.locator('#slotList button').first().click();
  await page.locator('[data-gender="male"]').click();
  await page.locator('#newCharacterName').fill('단궁검증');
  await page.locator('#createCharacter').click();
  await page.waitForFunction(() => started && characterCreated && !window.leafLoading);
  for (const gender of ['male', 'female']) {
   await page.evaluate(gender => {
    if (menuOpen) closeMenu();
    custom.gender = gender;
    p.job = 'archer';
    p.secondJob = null;
    p.level = 60;
    p.map = KING_WELCOME;
    p.kingTokens = KING_TOKEN_GOAL;
    p.equipment = {weapon:'shortbow', armor:true};
    initializeCharacterState();
    openMenu('secondJob');
   }, gender);
   const card = page.locator('#chooseShadowArcher');
   assert.equal(await card.isEnabled(), true);
   assert.equal(await card.locator('img').getAttribute('src'), 'assets/job-cards/shadowArcher-'+gender+'.webp');
   await card.locator('img').evaluate(image => image.decode());
   await card.click();
   await page.waitForFunction(() => isShadowArcher() && p.equipment.weapon === 'shortbow' && !menuOpen && !window.leafLoading);
   await page.evaluate(async () => {
    const views=['front','side','walk','jump','punch','rock'];
    await Promise.all(views.map(v=>shadowArcherImage(v).decode()));
    const drawn=[];
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    const draw=g.drawImage.bind(g);
    g.drawImage=(image,...args)=>{drawn.push([image.src,args[0]]);draw(image,...args);};
    for(const kind of ['rock','punch']){
     for(let i=0;i<8;i++)hero(g,100,160,.85,0,{kind,dir:1,elapsed:(i+.1)/8,duration:1},false,false);
     const frames=drawn.slice(-8);
     if(!frames.every(([src,x],i)=>src.endsWith('-'+kind+'.webp')&&x===i*256))throw Error('Incorrect '+kind+' frames');
    }
    p.vy=0;adventurerLandingTime=0;
    hero(g,100,160,.85,0,null,false,true);
    hero(g,100,160,.85,0,null,false,false);
    hero(g,100,160,.85,11,null,false,false);
    p.vy=-300;hero(g,100,160,.85,0,null,false,false);p.vy=0;
    if(!['front','side','walk','jump'].every((v,i)=>drawn.slice(-4)[i][0].endsWith('-'+v+'.webp')))throw Error('Wrong shadow archer views');
    save();
    const saved=readCharacterSlot(activeCharacterSlot,true);
    if(saved.p.secondJob!=='shadowArcher'||saved.p.equipment.weapon!=='shortbow')throw Error('Shadow archer save');
   });
   console.log('PASS installed shadow archer',gender);
  }
 } finally {
  if (app) await app.close();
  fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250});
 }
}
verify(process.argv[2]).catch(error => {console.error(error);process.exitCode=1;});
