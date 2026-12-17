'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const expected=require('./base.json');
function prepare(root){
 const files={};
 for(const [file,hash] of Object.entries(expected)){
  const bytes=fs.readFileSync(path.join(root,file));
  if(crypto.createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('v1.0.675 원본과 다른 파일입니다. '+file);
  files[file]=bytes.toString('utf8');
 }
 function patch(file,a,b){
  if(files[file].split(a).length!==2)throw Error(file+' : '+a);
  files[file]=files[file].replace(a,()=>b);
 }
 patch('index.html','<script src="title-screen','<script src="story.js"></script><script src="title-screen');
 patch('index.html','</html>','<script src="lab.js"></script></html>');
 patch('title-screen.js',"     nameInput.value = '';","     nameInput.value = '모험가'+(index+1);");
 patch('title-screen.js','   nameInput.focus();','   nameInput.focus(); nameInput.select();');
 patch('title-screen.js','  newSlot = null;\n  characterCreated = true;', '  Story.start();\n  newSlot = null;\n  characterCreated = true;');
 patch('title-screen.js',' function enterCharacter(surface)',` window.replayOpening = () => {
  clearHeldInputs();
  started=false;
  playNewCharacterOpening(custom.gender);
 };
 function enterCharacter(surface)`);
 patch('title-screen.js','   enterCharacter(characterSelect);',`   if(characterSelect.hidden){
    leafSound.leaveTitle(); started=true; clearHeldInputs(); document.getElementById('world').focus();
   }else enterCharacter(characterSelect);`);
 files['audio.js']=files['audio.js'].replaceAll('little-leaf-audio','leaf-story-dev-audio');
 const hook=(a,b)=>patch('game.js',a,b);
 hook("SAVE='little-leaf-v1'","SAVE='little-leaf-story-dev-v2'");
 hook("'little-leaf-quickbar'","'leaf-story-dev-quickbar'");
 hook('custom,p:{level:p.level','custom,p:{story:p.story,level:p.level');
 hook('const PORTAL_X=430;', 'Story.register(MAPS);\nconst PORTAL_X=430;');
 hook('function initializeCharacterState(){','function initializeCharacterState(){\n Story.restore();');
 hook('const isSafeMap=()=>','const isSafeMap=()=>!!MAPS[p.map]?.storyId||');
 hook('function nextMapIndex(){','function nextMapIndex(){\n if(Story.here())return Story.exit();');
 hook('function previousMapIndex(){','function previousMapIndex(){\n if(Story.here())return;');
 hook('function starterSceneImages(index){','function starterSceneImages(index){\n index=MAPS[index]?.skin??index;');
 hook('const art=STARTER_SLIMES[p.map];','const art=STARTER_SLIMES[MAPS[p.map].skin??p.map];');
 hook('const atlas=STARTER_TERRAIN[p.map];','const atlas=STARTER_TERRAIN[MAPS[p.map].skin??p.map];');
 hook("'#222647'][p.map]","'#222647'][MAPS[p.map].skin??p.map]");
 hook(':STARTER_BACKDROPS[p.map];',':STARTER_BACKDROPS[MAPS[p.map].skin??p.map];');
 hook('cam=cameraForPlayer();refreshKingHUD();save();','cam=cameraForPlayer();Story.arrive();refreshKingHUD();save();');
 hook('function renderQuestBoard(map){','function renderQuestBoard(map){\n if(Story.here())return Story.board();');
hook('p.potions--;p.hp','p.potions--;Story.healed();p.hp');
 hook('function talk(){','function talk(){\n if(Story.here())return Story.talk();');
 hook('function drawMapDecorations(){','function drawMapDecorations(){\n if(Story.here())return Story.scenery();');
 hook('const npcX=map.capitalStage','const npcX=Story.here()?Story.marker():map.capitalStage');
 hook('function update(dt){if(window.leafLoading)return;', 'function update(dt){if(window.leafLoading||Story.paused)return;');
 hook('function handleKeyDown(e){','function handleKeyDown(e){\n if(Story.paused)return;');
 hook('if(touchesPlayer){','if(touchesPlayer&&!Story.god){');
 hook('if(m.kingMinion)return;dropRewards(m);','if(m.kingMinion)return;if(Story.here()){Story.killed(m,kind);return;}dropRewards(m);');
 hook('if(m.t<=0&&!m.king&&!m.kingMinion)','if(m.t<=0&&!m.king&&!m.kingMinion&&!m.storyMob)');
 hook('function characterLevelCap(){return p.job?60:10;}','function characterLevelCap(){return Story.here()?60:p.job?60:10;}');
 hook('  draw();\n  if(action?.kind===\'zeroImpact\')','  draw(); Story.debug();\n  if(action?.kind===\'zeroImpact\')');
 patch('king-slime.js','p.hp-=damage;recordAdventurerHit(damage);','if(!Story.god) {p.hp-=damage;recordAdventurerHit(damage);}');
 for(let name of ['story.js','lab.js'])files[name]=fs.readFileSync(path.join(__dirname,name),'utf8');
 return files;
}
module.exports=prepare;
if(require.main===module){
 const files=prepare(process.argv[2]);
 fs.mkdirSync(process.argv[3],{recursive:true});
 for(const [file,data] of Object.entries(files))fs.writeFileSync(path.join(process.argv[3],file),data);
}
