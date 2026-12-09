'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright-core');

async function verify(executablePath) {
 const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'littleleaf-blade-'));
 let app;
 try {
  app = await _electron.launch({executablePath, env:{...process.env, LITTLELEAF_TEST_PROFILE:profile}});
  const page = await app.firstWindow();
  await page.locator('#titleStart').click();
  await page.locator('#slotList button').first().click();
  await page.locator('[data-gender="male"]').click();
  await page.locator('#newCharacterName').fill('쌍검검증');
  await page.locator('#createCharacter').click();
  await page.waitForFunction(() => started && characterCreated && !window.leafLoading);
  for (const gender of ['male', 'female']) {
   await page.evaluate(gender => {
    if (menuOpen) closeMenu();
    custom.gender = gender;
    p.job = 'warrior';
    p.secondJob = null;
    p.level = 60;
    p.map = KING_WELCOME;
    p.kingTokens = KING_TOKEN_GOAL;
    p.equipment = {weapon:'dualBlades', armor:true};
    initializeCharacterState();
    openMenu('secondJob');
   }, gender);
   const card = page.locator('#chooseBladeDancer');
   assert.equal(await card.isEnabled(), true);
   assert.equal(await card.locator('img').getAttribute('src'), 'assets/job-cards/bladeDancer-'+gender+'.webp');
   await card.locator('img').evaluate(image => image.decode());
   await card.click();
   await page.waitForFunction(() => isBladeDancer() && p.equipment.weapon === 'dualBlades' && !menuOpen && !window.leafLoading);
   await page.evaluate(async () => {
    await Promise.all(['front','side','walk'].map(v => bladeDancerImage(v).decode()));
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 240;
    const g = canvas.getContext('2d', {willReadFrequently:true});
    function render(walk, front) {
     g.clearRect(0,0,240,240);
     hero(g,120,200,.85,walk,null,false,front);
     if (!g.getImageData(0,0,240,240).data.some((v,i) => i%4===3 && v>128)) throw Error('Empty blade dancer');
     return canvas.toDataURL();
    }
    p.vy = 0;
    const frames = new Set([render(0,true), render(0,false)]);
    for (const dir of [-1,1]) {
     p.dir = dir;
     for (let i=0;i<8;i++) frames.add(render(8+i,false));
    }
    if (frames.size !== 18) throw Error('Expected distinct front, side and 16 walk views');
    save();
    const saved = readCharacterSlot(activeCharacterSlot,true);
    if (saved.p.secondJob !== 'bladeDancer' || saved.p.equipment.weapon !== 'dualBlades') throw Error('Blade dancer save failed');
   });
   console.log('PASS installed blade dancer card, advancement, save, poses and walk frames',gender);
  }
 } finally {
  if (app) await app.close();
  fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250});
 }
}
verify(process.argv[2]).catch(error => {console.error(error);process.exitCode=1;});
