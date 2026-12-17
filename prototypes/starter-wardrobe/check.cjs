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
      for (const { bit, name } of gear.slots) {
        const other = pixels(render(127 ^ bit));
        assert.ok(!Buffer.from(other.buffer).equals(Buffer.from(dressed.buffer)), label + ' ' + name);
        checks++;
      }
    }
  }
  assert.equal(checks,42 * 7);
  console.log(sex, '128 idle combinations, 42 frames,', checks, 'slot comparisons passed');
}

(async () => {
  for (const sex of ['male','female']) await check(sex);
})().catch(error => { console.error(error); process.exitCode = 1; });
