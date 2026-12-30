// Development-only drawing and menus. No grants, stat changes or persistent storage.
'use strict';
window.LeafFieldPreview=(()=>{
  let outfit=null,automatic=null;
  const current=row=>row&&row.owner===p&&row.slot===activeCharacterSlot&&row.sex===custom.gender;
  const hoe=()=>p.story?.id==='farm'&&p.story.status==='active'&&!!p.story.hoe&&!p.job;
  const broom=()=>window.LeafChapter?.broomWorn?.()===true;
  const toolInHand=()=>hoe()||broom();
  const real=()=>{
    const mask=window.LeafStoryOutfit.maskOf(p);
    return toolInHand()?mask&~16513:mask;
  };
  // A small forged, hooked blade and an ash handle. The fist covers the grip.
  let tool;
  function hoeArt(){
    if(tool)return tool;
    tool=document.createElement('canvas');tool.width=224;tool.height=160;
    const g=tool.getContext('2d');
    g.scale(2,2);g.translate(12,20);g.lineJoin='round';
    function shape(fill,points,line=0){
      g.beginPath();
      for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
      g.closePath();g.fillStyle=fill;g.fill();
      if(line){g.lineWidth=line;g.strokeStyle='#39251f';g.stroke()}
    }
    shape('#a35b2b',[-5,-5,64,-6,72,-3,72,4,0,6,-5,4],3);
    shape('#e3a357',[-3,-3,64,-4,62,0,-3,2]);
    shape('#ffe098',[3,-3,49,-4,27,-2,3,-1]);
    for(let x=7;x<20;x+=5)shape('#734029',[x,-5,x+2,-5,x+6,5,x+4,5]);
    shape('#596368',[56,-8,70,-10,78,-5,83,5,85,21,79,36,63,50,46,54,53,43,62,26,68,11,64,7,56,7],3);
    shape('#909b94',[70,-7,77,-3,81,7,81,21,74,34,52,50,63,29,71,12]);
    shape('#d1d9c7',[75,4,79,8,77,20,70,32,56,45,65,29]);
    shape('#fff8d8',[50,51,65,43,78,32,70,42,62,48]);
    shape('#b18a50',[55,-7,64,-8,64,7,55,7],2);
    shape('#ffdb80',[57,-5,62,-5,62,-2,57,-1]);
    return tool;
  }
  function drawHoe(g,x,y,angle,unit,isBroom=broom()){
    const pose=isBroom&&typeof StoryEvents!=='undefined'&&StoryEvents.heroMotion?.();
    if(pose?.hand==='empty')return;
    g.save();g.translate(x,y);g.rotate(pose?.hand?1.02-1.86*pose.lift:angle-.13);g.scale(unit,unit);
    if(pose?.hand==='raise'||pose?.hand==='sword'){
      const bar=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
      bar(-16,-3,32,6,'#482525');bar(-17,-4,6,8,'#efb44c');
      bar(11,-13,7,26,'#63361e');bar(12,-11,5,22,'#ffce61');
      bar(18,-6,58,12,'#324765');bar(18,-5,58,5,'#f7ffff');bar(18,0,58,5,'#86aed3');
      for(let i=0;i<6;i++){
       bar(76+2*i,-6+i,2,12-2*i,'#324765');
       bar(76+2*i,-5+i,2,5-i,'#f7ffff');
      }
      bar(12,-3,6,6,'#3389be');bar(13,-2,3,3,'#aeffff');
      g.restore();return;
    }
    if(isBroom){
      const strip=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
      strip(-15,-4,75,9,'#45251c');strip(-13,-2,71,5,'#b57436');strip(-12,-2,68,2,'#ffe2a2');
      for(let i=-4;i<=4;i++){
        g.save();g.translate(48,i*1.5);g.rotate(i*.095);
        const len=33-(Math.abs(i)%3)*2;
        strip(0,-4,len,8,'#62331d');strip(1,-2,len-3,5,i%2?'#e6a33f':'#ffd674');
        strip(8,-1,len-13,1,'#aa6125');g.restore();
      }
      strip(45,-10,10,21,'#502626');strip(47,-9,6,19,'#b33b27');strip(49,-8,2,16,'#ffaf52');
    }else g.drawImage(hoeArt(),-12,-20,112,80);
    g.restore();
  }
  // Compose the original front portrait without borrowing the live actor or a fitting.
  async function slotPortrait(save,signal){
    const actor=save.p,story=actor.story,book=story?.journal?.windhaven;
    if(actor.job)return window.LeafJobFront?.(actor,save.custom?.gender==='female'?'female':'male',signal);
    const hasHoe=story?.id==='farm'&&story.status==='active'&&!!story.hoe;
    const hasBroom=book?.palaceStep>=4&&book.broomEquipped===true&&!actor.gear?.equipped?.blade;
    const mask=window.LeafStoryOutfit.maskOf(actor)&(hasHoe||hasBroom?~16513:-1);
    const sex=save.custom.gender==='female'?'female':'male';
    const tool=hasHoe||hasBroom?(...args)=>drawHoe(...args,hasBroom):null;
    return window.LeafSlotFront(sex,mask,signal,tool);
  }
  function paint(g,image){
    g.drawImage(image.surface,-image.x,-image.y);
    const r=image.grip;
    if(r&&toolInHand())drawHoe(g,r.x,r.y,r.angle,r.length/64);
  }
  const identity=()=>({owner:p,slot:activeCharacterSlot,sex:custom.gender});
  function discard(){
    automatic?.controller?.abort();automatic=null;outfit=null;
  }
  function verify(){
    if(!started||p.job||!Number.isInteger(activeCharacterSlot)||
       (outfit&&!current(outfit))||(automatic&&!current(automatic)))discard();
    if(outfit&&(outfit.baseline!==real()||toolInHand()))discard();
  }
  function snapshot(){
    verify();
    return {mask:outfit?.mask??real(),preview:!!outfit,sets:!!outfit&&!Number.isInteger(outfit.mask)};
  }
  // Actual gear publishes complete actions. Previews wait for all 42 frames.
  function buffer(clips,id,k,height,source,cx,cy,grip){
    if(!Object.hasOwn(frames,id)||k<0||k>=frames[id]||!Number.isInteger(k)||!height||!source)
      throw Error('모션의 프레임 규격을 확인하세요.');
    const row=clips[id]??=[];
    if(row[k])throw Error('같은 프레임이 중복되었습니다.');
    const factor=176/height,surface=document.createElement('canvas');
    surface.width=Math.ceil(source.width*factor);surface.height=Math.ceil(source.height*factor);
    const g=surface.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(source,0,0,source.width*factor,source.height*factor);
    row[k]={surface,x:cx*factor,y:cy*factor,grip:grip&&{
      x:grip.x*factor,y:grip.y*factor,angle:grip.angle,length:grip.length*factor}};
  }
  function complete(clips){
    return Object.entries(frames).every(([id,n])=>clips[id]?.length===n&&clips[id].filter(Boolean).length===n);
  }
  // The equipment panel reads the character even while the field shows a fitting.
  function sync(actual=false){
    verify();
    if(!eligible()&&!(actual&&started&&!p.job&&Number.isInteger(activeCharacterSlot)&&!StoryTrial.active()&&real()))return null;
    if(outfit&&!actual)return outfit;
    const mask=real();
    if(automatic&&automatic.mask!==mask){
      automatic?.controller.abort();automatic=null;
    }
    if(!window.LeafFieldKit||(!mask&&!p.story?.id))return null;
    if(!automatic){
      const controller=new AbortController(),record={...identity(),controller,mask,clips:{}};
      automatic=record;
      const next={};
      let portraitReady;
      record.first=new Promise(resolve=>{portraitReady=resolve});
      record.ready=window.LeafFieldKit.bake(record.sex,mask,(...args)=>{
        buffer(next,...args);
        const [id,k]=args;
        if(id==='idle'&&k===0){record.portrait=next.idle[0];portraitReady()}
        // Only expose this character's complete action. Never alternate
        // equipped and native frames while the rest of the sheet loads.
        if(automatic===record&&next[id].filter(Boolean).length===frames[id])
          record.clips[id]=next[id];
      },controller.signal,false).then(()=>{
        if(automatic!==record||!current(record)||!eligible()||real()!==mask)return;
        if(!complete(next))throw Error('장비 프레임 누락');
        record.clips=next;
      }).catch(error=>{
        if(!controller.signal.aborted){record.failed=true;console.warn('모험가 장비 그림을 불러오지 못했어요.',error)}
      }).finally(()=>portraitReady());
    }
    return automatic;
  }
  function reset(){
    // Trading identical copies can change a UID or stats without changing art.
    outfit=null;
    if(automatic?.failed)discard();
    status();return sync();
  }
  async function preview(mask,signal,onFirst){
    if(toolInHand()||!eligible()||!Number.isInteger(mask)||mask<0||mask>0x1fffff)return false;
    const next={...identity(),mask,baseline:real(),clips:{}};
    if(mask||p.story?.id){
      await window.LeafFieldKit.bake(next.sex,mask,(...args)=>{
        buffer(next.clips,...args);
        if(args[0]==='idle'&&args[1]===0)onFirst?.(next.clips.idle[0]);
      },signal);
      if(!complete(next.clips))throw Error('장비 프레임 누락');
    }
    if(signal.aborted||!current(next)||!eligible()||next.baseline!==real())return false;
    discard();outfit=next.mask===0&&!next.baseline?null:next;
    if(!outfit&&complete(next.clips))automatic={...next,controller:new AbortController()};
    status();
    return true;
  }
  function storyMask(){
    verify();
    const preview=outfit?.owner===p&&outfit.slot===activeCharacterSlot&&outfit.sex===custom.gender
      ?outfit.mask:0;
    return window.LeafStoryOutfit.maskOf(p,preview);
  }
  const prologue=window.LeafStoryOutfit?.connect(StoryMotionArt,storyMask);
  const frames={idle:6,walk:6,attack:7,punch:6,rock:6,jump:7,hit:4};
  function eligible(){
    if(!started || p.job || !Number.isInteger(activeCharacterSlot) || StoryTrial.active())return false;
    const a=adventurerAppearance(custom);
    return !a.tunic && a.head===(custom.gender==='female'?'2-0':null);
  }
  // While the first frames decode, and for custom clothing, keep the native
  // layered pose but suppress the old sword layer only for this draw.
  function unarmed(g,x,y,scale,walk,attack){
    if(typeof drawLayeredAdventurer!=='function'||!p.story?.id||(real()&1&&!attack?.gathering))return false;
    const original=adventurerLayerPose;
    let frame,shown;
    try{
      adventurerLayerPose=(...args)=>{frame=original(...args);frame.showSword=false;return frame};
      shown=drawLayeredAdventurer(g,x,y,scale,walk,attack);
    }finally{adventurerLayerPose=original}
    if(shown&&frame&&toolInHand()){
      const u=124*scale/.85/1507;
      g.save();g.translate(x,y);g.scale((attack?.dir??p.dir)*u,u);g.translate(-295,-1507);
      g.translate(287+frame.reach,1054+frame.bob);g.rotate(frame.lean);g.translate(-287,-1054);
      g.translate(428,671);g.rotate(frame.arm);drawHoe(g,92,340,.62+frame.sword,4.2);g.restore();
    }
    if(!shown&&typeof drawAdventurer==='function'){
      drawAdventurer(g,x,y,scale,walk,attack?.kind==='basic'?{...attack,kind:'punch'}:attack);
      return true;
    }
    return shown;
  }
  // Follow the original player's pose clock, airborne check, direction, field scale and hit flash.
  // The story grants each plant on Space. Keep this short gesture cosmetic:
  // it never enters the combat clock or changes a save, facing or inventory.
  const crops={
    farm:  ['attack0','attack1','attack2','attack3','attack4','attack4','attack5','attack6'],
    fruit: ['punch0','punch1','punch2','punch3','punch3','punch4','punch5','punch0'],
    flower:['attack0','jump6','attack4','attack4','attack3','punch2','punch1','attack0']
  };
  let picking;
  function harvest(id,point){
    if(p.job||!Object.hasOwn(crops,id)||!point||p.hp<=0)return;
    const dx=point[0]-p.x;
    picking={...identity(),id,map:p.map,x:p.x,y:p.y,dir:Math.sign(dx)||p.dir||1,
      distance:Math.abs(dx),start:performance.now()};
  }
  function warmHands(actor){
    if(!actor||!(actor.mask&1)||actor.hands||actor!==automatic||!['fruit','flower'].includes(p.story?.id)||
       p.story.status!=='active'||!['hill','flowers'].includes(MAPS[p.map].storyId))return;
    // A sheathed dagger is temporary. Never remove or re-equip the saved blade.
    const hands=actor.hands={},select=(move,k)=>Object.values(crops).some(row=>row.includes(move+k));
    window.LeafFieldKit.bake(actor.sex,actor.mask&~16513,(...a)=>buffer(hands,...a),actor.controller.signal,false,false,select)
      .catch(e=>{if(!actor.controller.signal.aborted)console.warn('채집 자세 준비 실패',e)});
  }
  function pickingPose(attack,walk,scene){
    const s=picking;
    if(!s)return;
    const f=(performance.now()-s.start)/(s.id==='farm'?490:460);
    if(f<0||f>=1||!current(s)||s.map!==p.map||s.id!==p.story?.id||attack||walk||scene||p.hp<=0||
       menuOpen||Story.paused||p.vx||Math.abs(p.vy||0)>1||Math.abs(s.x-p.x)>2||Math.abs(s.y-p.y)>2||
       window.LeafFieldReaction?.active?.()){
      picking=null;return;
    }
    const row=crops[s.id],name=row[Math.floor(f*row.length)];
    const shift=Math.min(1,4*f,4*(1-f))*Math.max(-16,Math.min(15,s.distance-(s.id==='farm'?54:s.id==='fruit'?45:36)));
    return {state:name.slice(0,-1),index:Number(name.at(-1)),dir:s.dir,shift,f,id:s.id};
  }
  function bareHands(){
    return !toolInHand()&&!(outfit&&!Number.isInteger(outfit.mask))&&!((outfit?.mask??real())&1);
  }
  function draw(g,x,y,scale,walk,attack){
    if(g!==ctx)return false;
    window.LeafGearUI?.near();
    if(!started||p.job||StoryTrial.active()||(!outfit&&!automatic&&!p.gear&&!p.story?.id))return false;
    if((!p.story?.id&&(StoryEvents.active() || StoryDialogue.active())) ||
       (p.story?.id==='dream' && p.story.prologue==='wake') ||
       (attack&&!['basic','punch','rock'].includes(attack.kind)))return false;
    const scene=StoryEvents.heroMotion?.();
    const visible=sync(!!scene);
    warmHands(visible);
    const hand=pickingPose(attack,walk,scene);
    // Keep basic damage and its impact clock. Pull in, extend at contact, then recoil.
    if(attack?.kind==='basic'&&bareHands()){
      attack={...attack,kind:'punch'};
      const k=adventurerMotionFrame(walk,attack,0,0,time).index;
      x+=(attack.dir??p.dir)*[-2,-4,1,10,6,1][k]*scale;
    }
    if(!attack&&typeof TerrainTraversal!=='undefined'&&TerrainTraversal.climbing(MAPS[p.map])?.type==='rope'){
      g.save();g.translate(x,y);g.scale(scale/.85,scale/.85);g.translate(-x,-y);
      const drawn=TerrainTraversal.climber(g,MAPS[p.map],p,{mask:visible?.mask??real(),sex:custom.gender,kit:hoe()?"hoe":broom()?"broom":null});
      g.restore();if(drawn)return true;
    }
    if(hand){
      const clips=visible?.mask&1?visible.hands:visible?.clips;
      const frame=clips?.[hand.state]?.[hand.index];
      if(frame){
        const unit=124*scale/.85/176;
        g.save();
        try{
          g.translate(x+hand.dir*hand.shift*scale/.85,y);g.scale(hand.dir*unit,unit);
          paint(g,frame);
        }finally{g.restore()}
        return true;
      }
      // A custom head or a cold sheet can still use the player's own layers.
      // Keep this local to drawing. No basic attack or damage is scheduled.
      const gesture={kind:hand.id==='farm'?'basic':'punch',dir:hand.dir,duration:1,
        impactAt:.4,elapsed:hand.f,gathering:true};
      if(unarmed(g,x+hand.dir*hand.shift*scale/.85,y,scale,0,gesture))return true;
    }
    if(!visible)return unarmed(g,x,y,scale,walk,attack);
    const airborne=p.y<(MAPS[p.map]?.harborFloor ? MAPS[p.map].harborFloor(p.x,performance.now()*.001)-1 : GROUND)-.01&&!platforms.some(b=>Math.abs(p.y-b.y)<.01&&p.x>b.x-12&&p.x<b.x+b.w+12);
    const reaction=window.LeafFieldReaction;
    const pose=reaction?.active()?{state:'hit',index:Math.min(3,Math.floor(reaction.elapsed/.067))}:scene??adventurerMotionFrame(walk,attack,p.vy,adventurerHitTime,time,airborne,
      adventurerLandingTime>0,visible.sex==='female');
    const image=visible.clips[pose.state]?.[pose.index]??
      (scene&&(visible.clips.idle?.[scene.index]??visible.portrait))??
      (pose.state==='hit'?visible.clips.idle?.[0]??visible.portrait:null);
    if(!image)return unarmed(g,x,y,scale,walk,attack);
    const unit=124*scale/.85/176;
    g.save();
    try{
      g.translate(x,y);g.scale((attack?.dir??p.dir)*unit,unit);
      g.imageSmoothingEnabled=true;
      paint(g,image);
    }finally{g.restore()}
    return true;
  }

  const byId=id=>document.getElementById(id);
  const dialog=document.createElement('dialog');
  dialog.id='leaf-gear-dev';
  dialog.setAttribute('aria-label','장비와 인터페이스 시험');
  dialog.innerHTML=`<header><nav aria-label="시험 화면">
    <button data-page="starter">모험가 장비실</button><button data-page="jobs">1차 직업 모션</button><button data-page="weapons">전용 무기</button><button data-page="prologue">프롤로그 검수</button>
    <button data-page="forge">강화 연습</button><button data-page="options">옵션 연습</button><button data-page="sets">세트 외형</button>
    <button data-page="catalog">상점 원화</button><button data-page="ui">UI 시안</button>
    </nav><div><button data-field>필드에서 입어보기</button><button data-exit>닫기</button></div></header>
    <section></section><footer role="status" aria-live="polite"></footer>`;
  const slot=dialog.querySelector('section'),note=dialog.querySelector('footer');
  const apply=dialog.querySelector('[data-field]'),exit=dialog.querySelector('[data-exit]');
  const tabs=Array.from(dialog.querySelectorAll('[data-page]'));
  const hints={
    starter:'몬스터 전용 7종 드롭은 장비 실험실에서 시험하세요. 장비실을 닫으면 시험 기록이 초기화됩니다.',
    weapons:'1차 8개 방어구 세트의 전용 무기 26종입니다. 같은 직업·기본 무기를 착용한 뒤 필드 외형을 시험하세요. 지급과 능력치는 미정입니다.',
    jobs:'검수 속도로 원본 칸을 순서대로 봅니다. 실제 전투 속도와 장비는 유지돼요.',
    prologue:'내 착용 보기로 프롤로그 외형을 확인하세요. 이 화면의 부위 선택은 실제 장비에 영향을 주지 않습니다.',
    forge:'연습 장비로 비용과 확률을 확인하세요. 장비실을 닫으면 결과가 초기화됩니다.',
    options:'시험 장비 21종을 무작위 옵션과 함께 획득합니다. 이곳의 연습 결과는 캐릭터에 반영되지 않아요.',
    sets:'왕실 수비대와 단풍 탐험대 외형을 시험합니다. 필드에는 현재 플레이 중인 모험가의 성별로 표시됩니다.',
    catalog:'상점 장비 14종입니다. 모험가 장비실에서 부위별로 섞어 입어 보세요.',
    ui:'브레이커 예시로 장비·스킬·스탯·퀵슬롯을 시험합니다. 실제 캐릭터에는 영향을 주지 않습니다.'
  };
  let page=null,busy=false,resetButton,show;
  function status(){
    if(!show)return;
    verify();
    const active=outfit && outfit.owner===p && outfit.slot===activeCharacterSlot && !p.job;
    resetButton.hidden=!active;
    show.textContent=active?'장비실 · 외형 시험 중':'장비실 · 가방 · 도감';
  }
  function switchPage(next){
    if(busy || !Object.hasOwn(hints,next))return;
    page=next;
    for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.page===page));
    for(const f of slot.children){
      f.hidden=f.dataset.page!==page;
      if(f.contentWindow) f.contentWindow.studioHidden=f.hidden;
    }
    let frame=slot.querySelector('[data-page="'+page+'"]');
    if(!frame){
      frame=document.createElement('iframe');
      frame.dataset.page=page;frame.title=tabs.find(b=>b.dataset.page===page).textContent;
      frame.onload=()=>{
        frame.contentWindow.studioHidden=frame.hidden;
        if(next==='prologue'&&prologue)frame.contentWindow.offerOutfit?.(custom.gender,storyMask());
        frame.contentWindow.addEventListener('keydown',e=>{
          if(e.code==='F8'&&!e.repeat){
            e.preventDefault();e.stopImmediatePropagation();leave();
          }else if(e.key==='Escape'&&page!=='ui'&&!frame.contentDocument.querySelector('dialog[open]')){
            e.preventDefault();leave();
          }
        },true);
      };
      frame.src='gear/'+next+'.html';slot.append(frame);
    }
    apply.hidden=page!=='starter' && page!=='sets';
    apply.disabled=!eligible();
    note.textContent=!apply.hidden&&apply.disabled?'필드 착용은 기본 외형의 전직 전 모험가만 지원합니다. 미리보기는 모두 이용할 수 있어요.':hints[next];
  }
  function enter(){
    const lab=byId('lab-box');
    if(!lab?.open||dialog.open||!started||window.leafLoading||StoryEvents.active()||StoryDialogue.active()||StoryTrial.active())return;
    window.LeafGearUI?.cancel();
    lab.close(); // No call to the lab's save-on-action path.
    clearHeldInputs();Story.paused=true;
    try{dialog.showModal();switchPage('starter')}
    catch(err){leave();throw err}
  }
  function leave(){
    if(busy)return;
    page=null;
    slot.replaceChildren();dialog.close();
    Story.paused=false;clearHeldInputs();
    byId('world')?.focus();status();
  }
  async function wear(){
    if(!eligible()||busy||!dialog.open)return;
    const frame=slot.querySelector('iframe:not([hidden])');
    const bake=frame?.contentWindow?.makeLeafOutfit;
    if(!bake){note.textContent='장비 화면을 준비하고 있어요. 잠시 뒤 다시 눌러 주세요.';return}
    const pending={...identity(),baseline:real(),clips:{}};
    // Snapshot seven occupied slots and their grades from the same pose as the field bake.
    if(page==='starter')pending.mask=Number(frame.contentDocument?.getElementById('scene')?.dataset.gear)&0x1fffff;
    let total=0,done=false;
    const buttons=[...tabs,apply,exit];
    busy=true;slot.inert=true;
    buttons.forEach(b=>b.disabled=true);
    try{
      const enabled=await bake(pending.sex,async(id,k,height,source,cx,cy)=>{
        buffer(pending.clips,id,k,height,source,cx,cy);
        note.textContent='필드용 외형 준비 중　'+(++total)+' / 42';
        if(total%3===0)await new Promise(resolve=>setTimeout(resolve,0));
      });
      if(!eligible()||p!==pending.owner||activeCharacterSlot!==pending.slot||custom.gender!==pending.sex||
         pending.baseline!==real()||(enabled&&(total!==42||!complete(pending.clips))))throw Error('캐릭터나 모션 상태가 바뀌었어요. 다시 시도하세요.');
      discard();outfit=enabled?pending:null;done=true;
    }catch(err){
      note.textContent=err.message||'장비 그림을 확인하지 못했어요. 다시 시도하세요.';
    }finally{
      busy=false;slot.inert=false;buttons.forEach(b=>b.disabled=false);
    }
    if(done)leave();
  }
  function attach(){
    const panel=byId('lab-box');
    if(!panel)return;
    document.body.append(dialog);
    const row=document.createElement('section');
    row.id='leaf-gear-row';
    row.innerHTML='<strong>장비 · UI</strong><button data-open></button><button data-reset hidden>필드 외형 해제</button><button data-style aria-pressed="true">새 UI 켜짐</button>';
    byId('lab-status').after(row);
    show=row.querySelector('[data-open]');show.onclick=enter;
    resetButton=row.querySelector('[data-reset]');resetButton.onclick=reset;
    new MutationObserver(status).observe(panel,{attributes:true,attributeFilter:['open']});
    const theme=row.querySelector('[data-style]');
    document.documentElement.classList.add('leaf-parchment');
    theme.onclick=()=>{
      const on=document.documentElement.classList.toggle('leaf-parchment');
      theme.setAttribute('aria-pressed',String(on));theme.textContent=on?'새 UI 켜짐':'새 UI 꺼짐';
    };
    for(const b of tabs)b.onclick=()=>switchPage(b.dataset.page);
    apply.onclick=wear;exit.onclick=()=>leave();
    dialog.oncancel=e=>{e.preventDefault();leave()};
    status();
  }
  // Registered before lab.js to avoid opening another F8 window while this one is visible.
  window.addEventListener('keydown',e=>{
    if(dialog.open&&e.code==='F8'){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)leave();
    }
  },true);
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',attach,{once:true});
  else attach();
  return Object.freeze({draw,paint,harvest,slotPortrait,hoe,bareHands,prologue,eligible,snapshot,preview,reset,sync,discard});
})();

// Preserve the same equipped body renderer for recoil and knockdown. The
// original map-specific recovery runs exactly once, after the fall.
window.LeafFieldReaction=(()=>{
 let fall=null;
 function active(){
  if(fall&&(fall.actor!==p||fall.slot!==activeCharacterSlot||fall.map!==p.map||!started))fall=null;
  return !!fall;
 }
 function begin(recover){
  if(active())return;
  if(p.secondJob){recover();return}
  clearHeldInputs();
  action=null;playerHitFlashUntil=0;adventurerLandingTime=0;
  p.hp=0;p.vx=p.vy=0;
  if(typeof TerrainTraversal!=='undefined')TerrainTraversal.detach();
  const ground=typeof GROUND==='number'?GROUND:p.y;
  let floor=Math.max(p.y,ground);
  if(typeof platforms!=='undefined')for(const b of platforms){
   if(b.y>=p.y&&p.x>b.x-12&&p.x<b.x+b.w+12)floor=Math.min(floor,b.y);
  }
  fall={actor:p,slot:activeCharacterSlot,map:p.map,elapsed:0,drop:floor-p.y,recover};
 }
 function finish(){
  if(!active())return;
  const done=fall.recover;fall=null;
  adventurerHitTime=0;playerHitFlashUntil=0;clearHeldInputs();done();
 }
 function tick(dt){
  if(!active())return false;
  fall.elapsed+=dt;
  if(fall.elapsed>=.76){finish();return false}
  return true;
 }
 function paint(g,scale,flash,draw){
  const down=active(),dir=p.dir===-1?-1:1;
  const t=down?fall.elapsed:0,hit=Math.max(0,Math.min(1,(.48-flash)/.3));
  const recoil=down?Math.sin(Math.PI*Math.min(1,t/.22)):flash>0?Math.sin(hit*Math.PI):0;
  g.save();
  try{
   g.translate(p.x,p.y);
   if(down){
    const u=Math.max(0,Math.min(1,(t-.09)/.39)),angle=u*u*(3-2*u);
    const lean=p.equipment?.weapon==='greatsword'?1:-1;
    const lift=Math.sin(angle*Math.PI/2);
    const bounce=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.48)/.12)));
    g.translate(dir*(-recoil*9-lean*angle*25),fall.drop*Math.min(1,t*t/.22)/fieldArtScale.player-(lift*24+bounce*4)*scale);
    g.rotate(dir*(lean*angle*1.49-recoil*.15));
    g.globalAlpha*=1-Math.max(0,(t-.61)/.15);
   }else if(recoil){
    g.translate(-dir*recoil*6,-recoil*2);g.rotate(-dir*recoil*.105);
   }
   g.translate(-p.x,-p.y);
   if(!down&&!action&&p.job&&!p.secondJob&&typeof TerrainTraversal!=='undefined'){
    const map=MAPS[p.map];
    if(TerrainTraversal.climbing(map)?.type==='rope'){
     const items=window.LeafFirstJob.load(p).items;
     g.save();g.translate(p.x,p.y);g.scale(scale,scale);g.translate(-p.x,-p.y);
     const drawn=TerrainTraversal.climber(g,map,p,{sex:custom.gender,items,kit:p.equipment?.weapon});
     g.restore();if(drawn)return;
    }
   }
   draw();
  }finally{g.restore()}
 }
 function block(e){
  if(active()){
   e.preventDefault();e.stopImmediatePropagation();
  }
 }
 for(const type of ['keydown','pointerdown','click'])window.addEventListener(type,block,true);
 window.addEventListener('pagehide',finish,true);
 return Object.freeze({begin,active,finish,tick,paint,get elapsed(){return fall?.elapsed??0}});
})();
