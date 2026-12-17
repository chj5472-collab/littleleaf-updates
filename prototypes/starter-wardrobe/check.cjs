// Optional pixel checks for contributors. No dependencies are required to run the viewer.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { Image, Path2D, createCanvas } = require('@napi-rs/canvas');

global.window = global;
global.Path2D = Path2D;
global.document = { createElement: () => createCanvas(1, 1) };
global.Image = class extends Image {
  set src(name) { super.src = fs.readFileSync(path.resolve(__dirname, name)); }
};
global.LeafEquipment = require('./equipment.js');
require('./poses.js');
require('./gear.js');
const gear = window.LeafGear;

function pixels(c) {
  return c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
}

function checkEdges(sprite, rgba, label) {
  const { width, height } = sprite;
  const alpha = (x,y) => rgba[(y * width + x) * 4 + 3];
  for (let x=0; x<width; x++) {
    assert.ok(Math.max(alpha(x,0), alpha(x,height-1)) < 26, label + ' vertical crop');
  }
  for (let y=0; y<height; y++) {
    assert.ok(Math.max(alpha(0,y), alpha(width-1,y)) < 26, label + ' horizontal crop');
  }
}

async function check(sex) {
  let checks = 0;
  await gear.ready();
  await gear.prepare(sex,'idle');
  const combinations = new Set();
  for (let mask=0; mask<128; mask++) {
    const rgba = pixels(gear.sprite(sex, 'idle', 0, mask));
    combinations.add(createHash('sha256').update(rgba).digest('hex'));
  }
  assert.equal(combinations.size,128,sex + ' distinct idle loadouts');
  for (const { id, n } of gear.motions) {
    await gear.prepare(sex, id);
    for (let k=0; k<n; k++) {
      const label = [sex,id,k].join('/');
      const render = mask => gear.sprite(sex,id,k,mask);
      const full = render(127), dressed = pixels(full), base = render(0);
      checkEdges(full,dressed,label);
      checkEdges(base,pixels(base),label);
      const camp = render(16383), premium = pixels(camp);
      checkEdges(camp,premium,label+' camp');
      // Replace one camp item at a time with its standard equivalent.
      for(const {bit,name} of gear.campSlots){
        const swap=pixels(render(16383 ^ (bit<<7)));
        assert.ok(!Buffer.from(swap.buffer).equals(Buffer.from(premium.buffer)),label+' '+name);
      }
      const wild=127*16385, hunter=render(wild), loot=pixels(hunter);
      checkEdges(hunter,loot,label+' hunt');
      for(const {bit,name} of gear.huntSlots){
        const swapped=pixels(render(wild ^ (bit<<14)));
        assert.ok(!Buffer.from(swapped.buffer).equals(Buffer.from(loot.buffer)),label+' '+name);
      }
      // Hidden weapons must disappear independently of the clothing.
      for (const rest of [0,126,16383 & ~129,wild & ~16385]) {
        const hidden = gear.sprite(sex,id,k,rest,{weaponVisible:false});
        const bare = pixels(hidden);
        checkEdges(hidden,bare,label+' hidden');
        const ironHidden = gear.sprite(sex,id,k,rest|1,{motionId:'wake',guard:null});
        assert.deepEqual(pixels(ironHidden),bare,label+' visible weapon leak');
        const hiddenSteel = gear.sprite(sex,id,k,rest|129,{weaponVisible:false});
        assert.deepEqual(pixels(hiddenSteel),bare,label+' steel leak');
        const hiddenCrystal=gear.sprite(sex,id,k,rest|16385,{weaponVisible:false});
        assert.deepEqual(pixels(hiddenCrystal),bare,label+' crystal leak');
        for(const bit of [0,1,129,16385]) {
          const shown = pixels(render(rest|bit));
          assert(!Buffer.from(bare.buffer).equals(Buffer.from(shown.buffer)), label+' weapon not restored');
        }
      }
      for (const { bit, name } of gear.slots) {
        const other = pixels(render(127 ^ bit));
        assert.ok(!Buffer.from(other.buffer).equals(Buffer.from(dressed.buffer)), label + ' ' + name);
        checks++;
      }
    }
  }
  assert.equal(checks,42 * 7);
  console.log(sex, '128 idle combinations, 42 visible/hidden frames,', checks, 'standard +',checks,'camp +',checks,'hunt slot comparisons passed');
}

// A small two-cell transparent test strip isolates the three draw passes.
// No prologue sprite files or game state are required for this contract test.
function checkStory() {
  const image=createCanvas(16,8), source=image.getContext('2d');
  source.fillStyle='#00ff00';source.fillRect(10,2,4,5);
  const ctx=createCanvas(16,16).getContext('2d');
  for(const mask of [0,1,126,127])for(const dir of [-1,1]){
    for(const motionId of ['sleep','wake','palm','idle']){
      const passes=[];
      ctx.clearRect(0,0,16,16);
      const plan=gear.drawStoryFrame(ctx,{motionId,image,k:1,cell:[8,8],root:[4,7],x:8,y:12,mask,dir,
        drawBack:()=>passes.push('back'),drawOutfit:(g,p)=>{passes.push('outfit');assert.equal(p.mask,mask)},
        drawWeapon:(g,p)=>{passes.push('weapon');assert.equal(p.weapon,mask&1?'iron_dagger':'worn_dagger')}});
      assert.equal(plan.weaponVisible,motionId==='idle');
      assert.deepEqual(passes,motionId==='idle'?['back','outfit','weapon']:['back','outfit']);
      assert.equal(ctx.getImageData(8,10,1,1).data[1],255);
    }
  }
  console.log('Story drawing order, direction, empty hand, fallback and iron weapon passed');
}

(async () => {
  checkStory();
  for (const sex of ['male','female']) await check(sex);
})().catch(error => { console.error(error); process.exitCode = 1; });
