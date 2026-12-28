const s=require('fs').readFileSync(process.env.GAME+'/game.js','utf8');
for(const [i,l] of s.split('\n').entries()){
 if(/magicBolt|fireball|function .*Projectile|function .*projectile|projectiles\.push|[Aa]rrow\.x|bolt\.x/.test(l)){
  for(let m of l.matchAll(/magicBolt|fireball|function .*?Projectile|function .*?projectile|projectiles\.push|[Aa]rrow\.x|bolt\.x/g))console.log('CHECK',i,l.slice(Math.max(0,m.index-90),m.index+220));
 }
}