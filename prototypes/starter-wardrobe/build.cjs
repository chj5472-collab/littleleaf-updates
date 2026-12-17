// Run from the repository root with Node.js, no packages required.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file));
const text = file => read(file).toString('utf8');
const image = file => 'data:image/' + path.extname(file).slice(1) + ';base64,' + read(file).toString('base64');
const pack = {};
for (const key of ['shop.webp', 'camp-atlas.webp', 'hunt.webp', 'motions.webp']) pack[key] = image(key);
for (const sex of ['male','female']) {
  for (const pose of ['idle','walk','attack','punch','rock','jump','hit']) {
    for (const suffix of ['.webp','-base.webp','-cloth.webp','-zones.png']) {
      const key = '../wardrobe/kit/' + sex + '/' + pose + suffix;
      pack[key] = image(key);
    }
  }
}
const css = text('wardrobe.css').replace('veranda.webp', () => image('veranda.webp'));
let html = text('index.html').replace('<link rel="stylesheet" href="wardrobe.css">', () => '<style>' + css + '</style>');
for (const script of ['poses.js','equipment.js','gear.js','../equipment-link/story-equipment.js','lab.js','panel.js','viewer.js']) {
  const prelude = script === 'poses.js' ? 'window.LeafPack=' + JSON.stringify(pack) + ';\n' : '';
  html = html.replace('<script src="' + script + '"></script>', () => '<script>\n' + prelude + text(script) + '\n</script>');
}
if (/\b(?:src|href)="(?!#)/.test(html) || (html.match(/data:image\//g) || []).length !== 60) {
  throw new Error('Check the offline scripts, styles and images.');
}
const output = path.resolve('LittleLeaf-Gear-Lab.html');
fs.writeFileSync(output, html);
console.log(output + ' (' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB)');
