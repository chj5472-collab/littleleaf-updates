const fs=require('fs'),dir=process.env.GAME;
for(const [i,l] of fs.readFileSync(dir+'/game.js','utf8').split('\n').entries())if(i>=1938&&i<=1975)console.log('LINE',i,l.slice(0,720));
for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.js'))){
for(const l of fs.readFileSync(dir+'/'+f,'utf8').split('\n'))if(/kind\s*:\s*['"](lightning|fireball|arrow)['"]/.test(l))console.log('SPELL',f,l.slice(0,250))
}