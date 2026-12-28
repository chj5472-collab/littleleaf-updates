const fs=require('fs'),dir=process.env.GAME;
for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.js'))){
 const c=fs.readFileSync(dir+'/'+f,'utf8');for(const q of ['function updateMagicBolt','function castMagicBolt','function shootMagic','function makeMagicBolt','function fireMagic','function shootArrow','function launchProjectile','function shootProjectile']){let i=c.indexOf(q);if(i>=0)console.log('SPELL',f,c.slice(i,i+1460).replace(/\n/g,' '))}
 for(const l of c.split('\n'))if(l.includes('projectiles.push')&&!l.includes('gameLoop'))console.log('SHOT',f,l.slice(Math.max(0,l.indexOf('projectiles.push')-70),l.indexOf('projectiles.push')+125))
}