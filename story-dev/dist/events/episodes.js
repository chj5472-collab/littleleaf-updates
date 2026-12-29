'use strict';
// An investigation holds a single, plain checkpoint on the current expedition
// page. It never edits the player, spawns enemies, or awards quest XP.
window.LeafEpisodes=(()=>{
 const scenes=new Map();
 let active=null;
 const copy=v=>JSON.parse(JSON.stringify(v));
 const arrows={left:'←',right:'→',up:'↑',down:'↓'};
 function register(chapter,scene){
  if(!Number.isInteger(chapter)||chapter<0||chapter>5||scenes.has(chapter)||!scene.goals?.length)throw Error('Invalid investigation '+chapter);
  scenes.set(chapter,scene);
 }
 function begin(chapter){return scenes.has(chapter)?{version:1}:null}
 function spec(c,a){return a?.episode?.version===1?scenes.get(c):null}
 function label(scene,slot,win=false){
  return win?'기록 복원':scene.goals[slot]||scene.goals[0];
 }
 function title(c,a){
  const scene=spec(c,a);
  if(!scene||a.clues.length!==2||a.step!==2||!a.episode.discovered)return '';
  return a.episode.won?'마지막 단서 확인':scene.title+' · 이어 하기';
 }
 function dialogue(c,lines){
  const [id,speaker]=LastLeaf.rows[c].speaker;
  return {type:'dialogue',lines:lines.map(line=>{
   const me=line.startsWith('@'),ian=line.startsWith('#');
   const rest=me||ian?line.slice(1):line;
   const face=rest.startsWith('+')?'happy':rest.startsWith('*')?'serious':'neutral';
   return {npcId:me?'player':ian?'ian':id,speaker:me?'모험가':ian?'기록관 이안':speaker,expression:face,line:face==='neutral'?rest:rest.slice(1)};
  })};
 }
 const readKey=()=>typeof bindings!=='undefined'?bindings.talk||'Space':'Space';
 const useName=()=>typeof keyName==='function'?keyName(readKey())||'Space':'Space';
 const validState=(scene,x)=>x&&typeof x==='object'&&Number.isInteger(x.step)&&x.step>=0&&x.step<scene.goals.length;
 function exchange(scene,s,input,env){
  const next=copy(s);
  const result=scene.act(next,input,env)||{};
  if(!validState(scene,next)||JSON.stringify(next).length>8000)throw Error('Invalid progress in '+scene.title);
  return {next,result,changed:JSON.stringify(next)!==JSON.stringify(s)};
 }
 // Draw the character with the same field renderer as combat. The local
 // animation clock always returns to its exact previous value, even on error.
 function renderActor(g,x,y,dir=1,distance=0,scale=.78,ghost=false){
  const before=time;
  g.save();
  try{
   g.translate(Math.round(x),Math.round(y));
   if(ghost){g.globalAlpha*=.68;g.filter='brightness(1.15) sepia(.85) hue-rotate(125deg)'}
   const factor=scale*(typeof fieldArtScale==='undefined'?1:fieldArtScale.player);
   g.scale((dir<0?-1:1)*(p.dir<0?-1:1)*factor,factor);
   const pose=StoryEvents.travelPose(distance,distance!==0,performance.now());
   if(pose.state==='walk')time=(pose.cycle+.01)*.5;
   hero(g,0,0,.85,distance?pose.cycle*2*Math.PI+.001:0,null);
  }finally{time=before;g.restore()}
 }
 function canvasLabel(g,value,x,y,color='#fff4cf',size=18,align='center'){
  g.save();
  g.font='bold '+size+'px "Malgun Gothic", "Noto Sans KR", sans-serif';
  g.textAlign=align;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=4;g.strokeStyle='#101c20';g.fillStyle=color;
  x=Math.round(x);y=Math.round(y);g.strokeText(String(value),x,y);g.fillText(String(value),x,y);g.restore();
 }
 function create(tag,parent,name,txt){
  const e=document.createElement(tag);if(name)e.className=name;if(txt!=null)e.textContent=txt;
  if(parent)parent.append(e);return e;
 }
 function keys(){
  return new Map([['ArrowLeft','left'],['ArrowRight','right'],['ArrowUp','up'],['ArrowDown','down'],
   ['KeyH','hint'],['Backspace','undo'],['Enter','use'],[bindings.left,'left'],[bindings.right,'right'],
   [bindings.jump,'up'],[bindings.dropThrough,'down'],[readKey(),'use']].filter(([k])=>k));
 }
 function open(c,a,check,backdrop,field){
  const scene=field?.scene||spec(c,a),mark=a.episode;
  if(!scene||!check()||active||Story.paused||menuOpen||window.leafLoading)return Promise.resolve(false);
  if(mark.won)return Promise.resolve(true);
  const env={chapter:c,response:field?.response,job:p.job,time:0,prev:null,elapsed:1,key:useName(),action:'',errors:0,advised:false,
   keepsake:c===5&&!!p.story.journal.finale.books[4]?.episode?.state?.extra,
   prior:field?[]:p.story.journal.finale.books.slice(0,c).map(b=>b?.response??null)};
  let s=validState(scene,mark.state)?copy(mark.state):scene.initial(env);
  if(!validState(scene,s))throw Error(scene.title);
  const dialog=create('dialog');dialog.id='ll-episode';dialog.dataset.chapter=c;dialog.setAttribute('aria-labelledby','ll-episode-title');
  const top=create('header',dialog),relic=create('img',top);
  if(field){
   const icon=create('canvas',null);icon.width=icon.height=104;
   field.icon(icon.getContext('2d'));icon.className='ep-clue';relic.replaceWith(icon);
  }else{relic.src='assets/story/finale/relic-'+c+'.webp';relic.alt=''}
  const pair=create('div',top);create('small',pair,null,field?.area||LastLeaf.rows[c].places[2]);
  create('h2',pair,null,scene.title).id='ll-episode-title';
  const status=create('strong',top,'ep-status');
  const canvas=create('canvas',dialog);canvas.width=960;canvas.height=376;canvas.setAttribute('aria-label',scene.title+' 현장');
  const g=canvas.getContext('2d',{alpha:false});
  env.label=(...args)=>canvasLabel(g,...args);env.actor=(...args)=>renderActor(g,...args);
  const sidebar=create('div',dialog,'ep-details'),goal=create('strong',sidebar),note=create('div',sidebar);
  note.setAttribute('role','status');
  const foot=create('footer',dialog),btns={};
  const button=(action,title,desc)=>{
   const b=btns[action]=create('button',foot,null,title);b.type='button';b.dataset.action=action;
   b.setAttribute('aria-label',desc||title);
   b.onclick=()=>{dialog.focus({preventScroll:true});input(action)};
   return b;
  };
  for(const k of ['left','up','down','right'])button(k,arrows[k],{left:'왼쪽',up:'위',down:'아래',right:'오른쪽'}[k]);
  button('use',env.key+' · 사용');create('span',foot,'ep-gap');button('undo','되돌리기');button('hint','힌트');button('leave','나가기');
  const undo=[],codes=keys(),start=performance.now();
  let last=start-2000,stamp=0,raf,lastKey=0,finish,won=false;
  function update(text='',kind=''){
   dialog.dataset.step=s.step;dialog.dataset.won=String(won);
   status.textContent=won?(scene.doneTitle||'조사 완료'):(scene.status?.(s)??((s.step+1)+' / '+scene.goals.length+'   '+label(scene,s.step)));
   goal.textContent=won?(field?.reward||'이제 세 번째 단서를 확인하세요.'):scene.help(s,env);
   note.textContent=text||(env.action&&scene.movementNote?.(s))||(mark.state?'마지막으로 살펴본 자리에서 이어갑니다.':typeof scene.start==='string'?scene.start:'막히면 힌트를 눌러 다음 행동을 확인하세요.');
   note.dataset.kind=kind;
   btns.undo.disabled=!undo.length||won;btns.hint.disabled=won;
   for(const k of Object.keys(arrows))btns[k].disabled=won;
   const useLabel=won?'계속':scene.useLabel||'사용';
   btns.use.textContent=env.key+' · '+useLabel;
   btns.use.setAttribute('aria-label',useLabel);
  }
  function close(done){
   if(active!==dialog)return;
   cancelAnimationFrame(raf);
   window.removeEventListener('keydown',key,true);
   active=null;
   if(dialog.open)dialog.close();
   dialog.remove();clearHeldInputs();
   if(check()){Story.paused=false;document.getElementById('world')?.focus({preventScroll:true})}
   else if(!StoryEvents.active()&&!menuOpen)Story.paused=false;
   finish(!!done&&check());
  }
  function persist(next,win){
   const backup={...mark};
   mark.state=copy(next);mark.won=!!win;
   try{if(save()===true)return true}catch{}
   for(const k of Object.keys(mark))delete mark[k];
   Object.assign(mark,backup);
   update('진행을 저장하지 못했어요. 저장 공간을 확인한 뒤 다시 시도하세요.','bad');
   return false;
  }
  function input(command){
   if(active!==dialog||!command)return;
   if(!check())return close(false);
   if(command==='leave')return close(false);
   if(won){if(command==='use')close(true);return}
   if(command==='hint'){env.advised=true;update(scene.hint(s,env),'hint');return}
   const back=command==='undo';if(back&&!undo.length)return;
   const {next,result,changed}=back?{next:undo.at(-1),result:{note:'한 번 전으로 돌아왔어요.',fx:'move'},changed:true}:exchange(scene,s,command,env);
   if((changed||result.won)&&!persist(next,result.won))return;
   last=performance.now();env.elapsed=0;env.action=command;env.prev=s;
   if(back)undo.pop();
   else if(changed){undo.push(s);if(undo.length>48)undo.shift()}
   if(result.fx==='bad')env.errors++;
   else if(s.step!==next.step||result.fx==='good'){env.errors=0;env.advised=false}
   if(env.errors>1)env.advised=true;
   s=next;won=!!result.won;
   if(typeof leafSound!=='undefined')leafSound.play(won?'questDone':result.fx==='bad'?'mechanicBoltClick':
    result.fx==='chime'||result.fx==='good'?'portal':'leafText');
   update(result.note||(!won&&env.advised?scene.hint(s,env):''),result.fx);
  }
  function key(e){
   if(e.isComposing||e.altKey||e.metaKey||e.ctrlKey||['Tab','F11'].includes(e.code))return;
   if((e.code==='Space'||e.code==='Enter')&&e.target?.tagName==='BUTTON'&&!e.repeat)return;
   const command=e.code==='Escape'?'leave':codes.get(e.code);
   if(!command)return;
   e.preventDefault();e.stopImmediatePropagation();
   const now=performance.now();
   if(e.repeat&&(!arrows[command]||now-lastKey<350))return;
   lastKey=now;input(command);
  }
  dialog.oncancel=e=>{e.preventDefault();close(false)};
  canvas.onclick=e=>{
   const b=canvas.getBoundingClientRect();
   if(!won&&scene.click)input(scene.click(s,(e.clientX-b.left)*960/b.width,(e.clientY-b.top)*376/b.height,env));
  };
  function paint(now){
   if(active!==dialog)return;
   if(!check()||!dialog.isConnected||!dialog.open){close(false);return}
   raf=requestAnimationFrame(paint);
   if(now-stamp<30)return;
   stamp=now;env.time=(now-start)/1000;env.elapsed=Math.max(0,(now-last)/1000);
   g.save();
   try{
    g.imageSmoothingEnabled=false;g.fillStyle='#122d32';g.fillRect(0,0,960,376);
    if(field){field.draw(g);g.fillStyle='rgba(7,23,32,.48)';g.fillRect(0,0,960,376)}
    else if(backdrop?.naturalWidth){
     const w=backdrop.naturalWidth,h=backdrop.naturalHeight,scale=Math.max(960/w,376/h);
     g.drawImage(backdrop,Math.floor((960-w*scale)/2),Math.floor((376-h*scale)/2),w*scale,h*scale);
     g.fillStyle='rgba(7,23,32,.42)';g.fillRect(0,0,960,376);
    }
    scene.draw(g,s,env);
   }catch(error){close(false);throw error}finally{g.restore()}
  }
  const promise=new Promise(resolve=>{finish=resolve});
  update();document.body.append(dialog);dialog.showModal();dialog.focus({preventScroll:true});
  clearHeldInputs();Story.paused=true;active=dialog;window.addEventListener('keydown',key,true);
  raf=requestAnimationFrame(paint);
  return promise;
 }
 return Object.freeze({register,begin,title,spec,dialogue,open,active:()=>!!active});
})();
