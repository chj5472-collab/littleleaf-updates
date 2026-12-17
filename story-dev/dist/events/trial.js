'use strict';
// A disposable fighter shares the current map, never the character's save slot.
const StoryTrial=(()=>{
 const choices=[
  ['warrior','greatsword','대검으로 가까운 적을 넓게 베세요.'],
  ['mage','staff','멀리서 화염을 터뜨려 여러 표적을 맞혀 보세요.'],
  ['archer','longbow','표적을 한 줄로 두고 관통 사격을 해 보세요.'],
  ['fighter','handWrap','연속 타격에 이어 발차기로 파고드세요.']
 ];
 const box=document.createElement('aside');
 box.id='leaf-trial';box.hidden=true;
 box.innerHTML='<header><div><small>환영의 수련장　·　Lv.16 체험</small><strong></strong></div><nav></nav><button data-act="back">복귀　Esc</button></header><section></section><footer><div></div><button data-act="reset">자리로　R</button><button data-act="finish">수련 마치기　Enter</button></footer>';
 document.body.append(box);
 const title=box.querySelector('strong'),info=box.querySelector('section'),bar=box.querySelector('footer div'),tabs=box.querySelector('nav');
 tabs.innerHTML=choices.map(([id],i)=>'<button data-act="'+i+'"><kbd>'+(i+1)+'</kbd>'+JOBS[id].name+'</button>').join('');
 let saved=null,index=0,skills=[],hits=0;
 function active(){return !!saved}
 function open(){
  if(saved||p.job||!started||Story.paused||menuOpen||!Story.match()||p.story?.id!=='try'||p.story.status!=='ready')return;
  save();clearHeldInputs();
  saved={hero:p,slot:activeCharacterSlot,mobs,platforms,projectiles,floats,action,cam,jobEvents,jobFX,jobCooldowns,cool,skillCool,rockCool,jumpCool,jumpFX,immune,attack,diagonalJumpDirection,fighterHighJump,skillTab,visited:new Set()};
  activeCharacterSlot=null;
  document.body.classList.add('trying-job');box.hidden=false;
  try{choose(0)}catch(e){exit(false);throw e}
 }
 function choose(i){
  clearHeldInputs();index=i;
  const [id,weapon,tip]=choices[i];
  p=structuredClone(saved.hero);p.level=16;p.xp=0;
  setFirstJob(id);p.equipment={weapon,armor:true};
  skills=[JOBS[id].skills[0],JOBS[id].skills[2]];
  for(const k of skills)p.jobSkills[k]=1;
  p.hp=maxHP();p.mp=maxMP();p.dir=1;p.x=510;p.y=GROUND;p.vx=p.vy=0;
  action=null;jobCooldowns={};jobFX=[];jobEvents=[];floats=[];projectiles=[];platforms=[];
  immune=cool=skillCool=jumpCool=jumpFX=rockCool=attack=diagonalJumpDirection=0;
  fighterHighJump=false;cam=cameraForPlayer();hits=0;
  const gap=id==='mage'||id==='archer'?330:83;
  mobs=[0,1,2].map(n=>Object.assign(spawn(p.x+gap+n*119),{trialTarget:true,hp:1000000,maxHP:1000000,touch:0,xp:0}));
  prepareChangedPlayerArt();
  title.textContent=JOBS[id].name+'  ·  '+JOB_ITEMS[id][weapon].name;
  info.textContent=tip+'　← → 이동　↑ 점프';
  bar.innerHTML='<button data-act="basic"><kbd>X</kbd>기본 공격</button>'+skills.map((k,n)=>'<button data-act="skill'+n+'"><img alt="" src="'+jobSkillIcon(k)+'"><kbd>'+['A','S'][n]+'</kbd>'+JOB_SKILLS[k].name+'<em></em></button>').join('')+'<output></output>';
  refresh();hud()
 }
 function refresh(){
  for(const [i,b] of [...tabs.children].entries()){
   b.setAttribute('aria-pressed',String(i===index));
   b.classList.toggle('tested',saved.visited.has(i))
  }
  bar.querySelector('output').textContent='적중 '+hits+'회　·　체험 '+saved.visited.size+'/4';
 }
 function frame(){
  if(!saved)return;
  p.mp=maxMP();
  for(let i=0;i<2;i++){
   const wait=jobCooldowns[skills[i]]||0;
   const e=bar.children[i+1].querySelector('em'),value=wait>0?wait.toFixed(1):'';
   if(e.textContent!==value)e.textContent=value;
  }
 }
 function contact(){
  if(!saved)return;
  hits++;saved.visited.add(index);refresh()
 }
 function exit(finish){
  if(!saved)return;
  const original=saved;saved=null;
  clearHeldInputs();
  ({hero:p,slot:activeCharacterSlot,mobs,platforms,projectiles,floats,action,cam,jobEvents,jobFX,jobCooldowns,cool,skillCool,rockCool,jumpCool,jumpFX,immune,attack,diagonalJumpDirection,fighterHighJump,skillTab}=original);
  box.hidden=true;document.body.classList.remove('trying-job');
  if(finish&&Story.match()&&p.story.id==='try'&&p.story.status==='ready'){
   Story.accept(true);Story.complete()
  }
  refreshMenus();hud();$('world').focus({preventScroll:true});
  if(!finish)msg('모험가로 돌아왔어요. 레온에게 다시 말을 걸면 체험할 수 있어요.')
 }
 function run(key){
  if(!saved)return;
  if(key==='back'||key==='finish')return exit(key==='finish');
  if(key==='reset')return choose(index);
  if(/^[0-3]$/.test(key))return choose(Number(key));
  if(key==='jump')jump();
  if(key==='basic')hit();
  if(key==='skill0'||key==='skill1')castJobSkill(skills[Number(key.slice(-1))]);
 }
 box.onclick=e=>{const b=e.target.closest('[data-act]');if(b){run(b.dataset.act);b.blur()}};
 const controls={KeyX:'basic',KeyA:'skill0',KeyS:'skill1',KeyR:'reset',ArrowUp:'jump',Escape:'back',Enter:'finish',NumpadEnter:'finish',Digit1:'0',Digit2:'1',Digit3:'2',Digit4:'3'};
 function input(e){
  if(!saved||e.code==='F11'||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();e.stopImmediatePropagation();
  const dir=e.code==='ArrowRight'?'right':e.code==='ArrowLeft'?'left':null;
  if(dir)keys[e.type==='keydown'?'add':'delete'](bindings[dir]);
  else if(e.type==='keydown'&&!e.repeat)run(controls[e.code]);
 }
 window.addEventListener('keydown',input,true);window.addEventListener('keyup',input,true);
 window.addEventListener('blur',()=>{if(saved)clearHeldInputs()});
 return {open,active,frame,contact}
})();
