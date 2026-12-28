const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8')
const js=read('lab.html').replace('__JS__',()=>read('wardrobe.js'))
new Function(js.split('<script>')[1].split('</script>')[0])
fs.writeFileSync('LittleLeaf-Adventurer-Fit.html',js.replace('__DATA__',()=>read('frames.json')))
