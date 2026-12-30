'use strict';
// Original synthesized UI cues. Creates audio only from a direct button action.
window.LeafGearFeedback=(()=>{
 let audio=null;
 function context(){
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C)return null;
  return audio??=new C();
 }
 function play(kind){
  const bus=typeof leafSound!=='undefined'?leafSound.storyBus?.():null;
  const a=bus?.ac||context();if(!a)return false;
  const spec={codex:[[784,.13],[1175,.2],[1568,.37]],buy:[[1047,.09],[784,.16]],sell:[[784,.10],[1175,.13],[1568,.23]],max:[[523,.12],[659,.17],[784,.2],[1047,.33],[1319,.48]],success:[[523,.12],[659,.17],[784,.26]],miss:[[220,.12],[147,.22]],rare:[[620,.08],[930,.16]],heroic:[[520,.06],[820,.12],[1180,.2]],draw:[[330,.05],[460,.1]]}[kind];
  if(!spec)return false;
  const now=a.currentTime+(['success','miss','max'].includes(kind) ? .16 : 0);
  spec.forEach(([hz,duration],i)=>{
   const o=a.createOscillator(),g=a.createGain();o.type=kind==='miss'?'triangle':'sine';o.frequency.value=hz;
   g.gain.setValueAtTime(.0001,now+i*.055);g.gain.exponentialRampToValueAtTime(.06,now+i*.055+.012);
   g.gain.exponentialRampToValueAtTime(.0001,now+i*.055+duration);o.connect(g).connect(bus?.out||a.destination);
   o.start(now+i*.055);o.stop(now+i*.055+duration+.02);
  });return true;
 }
 // One cue per committed transaction, including a multi-item basket.
 function trade(kind,amount){
  if(kind==='sell')window.LeafHuntLog?.push('코인 '+amount.toLocaleString('ko-KR')+'원을 획득하였습니다.');
  try{play(kind)}catch{}
 }
 // Strike at the hammer's contact frame. Metallic partials ring on success;
 // a short downward clank and two dull rebounds signal a failed attempt.
 function strike(kind){
  const bus=typeof leafSound!=='undefined'?leafSound.storyBus?.():null;
  const a=bus?.ac||context();if(!a)return;
  if(a.state==='suspended')a.resume?.().catch(()=>{});
  const t=a.currentTime+.16,miss=kind==='miss';
  function tone(delay,hz,end,len,volume,type='sine'){
   const osc=a.createOscillator(),env=a.createGain(),start=t+delay;
   osc.type=type;osc.frequency.setValueAtTime(hz,start);
   osc.frequency.exponentialRampToValueAtTime(end,start+len);
   env.gain.setValueAtTime(.0001,start);
   env.gain.exponentialRampToValueAtTime(volume,start+.004);
   env.gain.exponentialRampToValueAtTime(.0001,start+len);
   osc.connect(env).connect(bus?.out||a.destination);
   osc.start(start);osc.stop(start+len+.01);
  }
  tone(0,385,94,.13,.115,'triangle');
  tone(0,2160,1840,.095,.042);tone(.002,3530,3210,.075,.025);
  if(miss){
   tone(.04,345,95,.34,.09,'triangle');
   tone(.23,196,107,.17,.065,'triangle');tone(.39,133,83,.22,.04);
  }else{
   const chord=kind==='max'?[659,831,988,1319,1661]:[659,988,1319];
   chord.forEach((hz,i)=>{
    tone(.055+i*.085,hz,hz,.43,.051);
    tone(.056+i*.085,hz*2.01,hz*2,.19,.012);
   });
  }
 }
 // Only play after a committed draw or choice. Use the existing effects mixer.
 function option(phase,rank){
  try{
   const bus=typeof leafSound!=='undefined'?leafSound.storyBus?.():null;
   const a=bus?.ac||context();if(!a)return;
   if(a.state==='suspended')a.resume?.().catch(()=>{});
   const notes=phase==='keep'?[587,440]:phase==='apply'?[659,988,1319]:
    rank===3?[523,659,784,1047,1319,1568]:rank===2?[494,740,988,1480]:[440,659,880];
   const step=phase==='apply'?.045:.065;
   notes.forEach((hz,i)=>{
    const t=a.currentTime+i*step,tail=phase==='keep'?.15:i===notes.length-1?.46:.22;
    const osc=a.createOscillator(),env=a.createGain();
    osc.type=phase==='keep'?'triangle':'sine';
    osc.frequency.setValueAtTime(phase==='draw'?hz*.88:hz,t);
    osc.frequency.exponentialRampToValueAtTime(hz,t+.04);
    env.gain.setValueAtTime(.0001,t);
    env.gain.exponentialRampToValueAtTime(i===notes.length-1?.055:.035,t+.009);
    env.gain.exponentialRampToValueAtTime(.0001,t+tail);
    osc.connect(env).connect(bus?.out||a.destination);
    osc.start(t);osc.stop(t+tail+.01);
   });
  }catch{}
 }
 const active=new WeakMap();
 function forge(node,result){
  if(!result||!node)return;
  active.get(node)?.();
  const ok=result.success,max=ok&&result.level===(window.LeafForge?.limit??10);
  try{strike(max?'max':ok?'success':'miss')}catch{}
  const center=node.querySelector('.lf-center'),target=center||node.querySelector('canvas');
  if(!target||!target.animate||window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
  const color=max?'#ffda54':ok?'#54ffd3':'#ff684f';
  const duration=max?1120:ok?1080:810;
  // The existing hammer hits the centered icon at 160 ms. Keep the hearth still.
  const pulse=target.animate([
   {filter:'brightness(1)'},
   {filter:'brightness(1.6) drop-shadow(0 0 6px '+color+')',offset:.12},
   {filter:'brightness(1)'}
  ],{delay:160,duration:duration-160});
  const kick=center?null:target.animate(ok?[
   {transform:'scale(1)'},{transform:'scale(.91)',offset:.27},
   {transform:'scale(1.16)',offset:.42},{transform:'scale(1)'}
  ]:[0,-4,3,-2,1,0].map(x=>({transform:'translateX('+x+'px)'})),
  {delay:ok?0:160,duration:ok?560:260});
  // A small local surface keeps every pixel inside the scrolling panel or dialog.
  const layer=document.createElement('canvas'),g=layer.getContext('2d');
  if(!g)return;
  if(getComputedStyle(node).position==='static')node.style.position='relative';
  layer.width=96;layer.height=72;layer.setAttribute('aria-hidden','true');
  const x=target.offsetLeft+target.offsetWidth/2,y=target.offsetTop+target.offsetHeight/2;
  layer.style.cssText='position:absolute;pointer-events:none;z-index:2;image-rendering:pixelated;width:192px;height:144px;left:'+(x-96)+'px;top:'+(y-72)+'px';
  node.append(layer);
  let frame;
  const start=performance.now(),count=max?28:ok?20:16;
  const particles=Array.from({length:count},(_,i)=>{
   const a=i*2*Math.PI/count,r=(max?46:ok?42:38)*(1-i%3*.11);
   return [Math.cos(a)*r,Math.sin(a)*r*.76];
  });
  function stop(){
   cancelAnimationFrame(frame);layer.remove();pulse.cancel();kick?.cancel();active.delete(node);
  }
  active.set(node,stop);
  function tick(now){
   const ms=Math.max(0,now-start);
   if(ms>=duration||!layer.isConnected||!target.isConnected)return stop();
   g.clearRect(0,0,96,72);
   const t=(ms-160)/(duration-160);
   function dot(x,y,c,size=1){
    g.fillStyle=c;g.fillRect(Math.round(48+x),Math.round(36+y),size,size);
   }
   if(t<0){
    for(let i=0;i<8;i++){
     const a=i*Math.PI/4,r=28-ms*.105;
     dot(r*Math.cos(a),r*Math.sin(a),'#fff1be',2);
    }
   }else{
    const f=1-(1-t)**3;
    // Two broken arcs peel away from the item on a miss.
    if(!ok&&t<.8){
     g.globalAlpha=Math.min(1,(.8-t)*3);
     for(let i=0;i<56;i++){
      if(i%7>4)continue;
      const a=i*Math.PI/28,r=17+f*11;
      const x=Math.cos(a)*r+Math.sign(Math.cos(a))*f*8;
      const y=Math.sin(a)*r*.82+t*t*(14+i%5*4);
      dot(x,y,'#621d26',3);dot(x,y,i%3?'#ff6041':'#ffd188',2);
     }
    }
    if(ok&&t<.68){
     g.globalAlpha=1-t/.68;
     for(let i=0;i<64;i++){
      const a=i*Math.PI/32,r=10+f*23;
      dot(Math.cos(a)*r,Math.sin(a)*r*.85,i%4?color:'#fffde4',2);
      if(i%8===0)for(let d=3;d<10;d++)dot(Math.cos(a)*(r+d),Math.sin(a)*(r+d)*.85,'#fffbd5',1);
     }
    }
    g.globalAlpha=Math.min(1,(1-t)*3);
    particles.forEach(([dx,dy],i)=>{
     const x=dx*f,y=ok?dy*f-9*t*t:dy*f*.48+30*t*t;
     if(!ok){
      for(let j=0;j<4;j++)dot(x-j*dx*.055,y-j*(1+t*2),j===0?'#fff3a2':j===1?'#ff9245':'#ae392c',j<2?2:1);
      return;
     }
     dot(x,y,i%2?color:'#fff7ce',2);
     if(ok&&i%3===0&&t<.8){
      for(const d of [-2,-1,2,3]){dot(x+d,y,color);dot(x,y+d,color)}
     }
    });
    if(max&&t>.2)for(let i=-1;i<=1;i++){
     const h=-20-4*f+Math.abs(i)*3;
     for(let d=-4;d<=4;d++)dot(i*10+d,h+Math.abs(d),color,2);
     dot(i*10,h,'#fffce3',2);
    }
   }
   g.globalAlpha=1;frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 // Take snapshots only at a manual equipment transaction, never from the draw loop.
 function snapshot(a,slot){
  if(typeof p==='undefined'||p!==a||slot!==activeCharacterSlot||typeof StoryLedger==='undefined')return null;
  const first=window.LeafFirstJob,load=first?.eligible(a)?first.load(a):null;
  const sets=new Map(),stats=new Map();
  for(const item of Object.values(load?.items||{})){
   if(!item.set)continue;
   for(const step of first.plan(item).setEffects){
    if(load.counts[item.set]>=step.count)sets.set(item.set+':'+step.count,
     {name:item.group+' '+step.count+'세트',effect:step.text});
   }
  }
  function add(name,value,unit='',digits=0){
   if(Number.isFinite(value))stats.set(name,{value:+value.toFixed(digits),unit,digits});
  }
  if(typeof basicPower==='function')add(a.job==='mage'?'주문력':'공격력',basicPower(),'',1);
  if(typeof defense==='function'){
   const base=defense();
   add('방어력',base+(load?first.defenseBonus(a,base):0));
  }
  if(typeof maxHP==='function')add('최대 HP',maxHP());
  if(typeof maxMP==='function')add('최대 MP',maxMP());
  add('치명타 확률',StoryLedger.critChance(a),'%',2);
  add('치명타 데미지',StoryLedger.critDamage(a),'%',2);
  add('받는 피해 감소',a.job?window.LeafFirstJob.stat(a,'reduce'):window.LeafEquipment.equippedBase(a,'pants'),'%',2);
  add('보행 속도 보너스',StoryLedger.bonus(a,slot).walkPct,'%',2);
  if(typeof attackInterval==='function')add('공격 간격',attackInterval()/(1+window.LeafEquipment.equippedBase(a,'gloves')/100),'초',2);
  if(typeof equippedWeapon==='function'){
   const weapon=equippedWeapon();
   add('사거리',weapon?.range??(!a.job||a.job==='warrior'||a.job==='fighter'?105:670));
  }
  const cape=load?.items.cape;
  return {a,slot,sets,stats,skill:cape?.chapter?cape.skill:null};
 }
 function changes(before,after){
  const rows=[];
  if(!before||!after||before.a!==after.a||before.slot!==after.slot)return rows;
  for(const [left,right,gain] of [[after,before,true],[before,after,false]]){
   for(const [id,s] of left.sets)if(!right.sets.has(id))
    rows.push({kind:'set',gain,label:s.name+(gain?' 발동':' 해제'),text:s.effect});
   if(left.skill&&left.skill!==right.skill)
    rows.push({kind:'skill',gain,label:gain?'고유 효과 발동':'고유 효과 해제',text:left.skill});
  }
  for(const [label,{value,unit,digits}] of after.stats){
   const old=before.stats.get(label)?.value;
   if(old===undefined||old===value)continue;
   const delta=+(value-old).toFixed(digits),diff=unit==='%'?'%p':unit;
   rows.push({kind:'stat',label,gain:label==='공격 간격'?delta<0:delta>0,
    text:old+unit+' → '+value+unit+' ('+(delta>0?'+':'')+delta+diff+')'});
  }
  return rows;
 }
 let dismiss=null;
 function present(rows,title,a,slot){
  dismiss?.();
  if(!rows.length||typeof document==='undefined'||!document.body)return;
  const gain=rows.some(r=>r.kind==='set'&&r.gain),loss=rows.some(r=>r.kind==='set'&&!r.gain);
  const accent=gain?'#ffe38a':loss?'#ffbf9a':'#88e9c3';
  const make=(tag,css,text)=>{
   const n=document.createElement(tag);n.style.cssText=css;
   if(text)n.textContent=text;return n;
  };
  const box=make('aside','position:fixed;right:10px;top:12px;z-index:2147483600;pointer-events:none;box-sizing:border-box;width:min(328px,calc(100vw - 20px));border-radius:9px;padding:10px 13px;background:linear-gradient(115deg,#183b37fa,#101f2afb);color:#fff7e3;border:1px solid '+accent+';box-shadow:0 4px 18px #0006;font:600 13px/1.45 "Malgun Gothic",sans-serif;word-break:keep-all;text-align:left');
  const panel=document.querySelector?.(menuOpen==='inventory'?'#inventoryPanel':'#characterPanel');
  const bounds=panel?.getBoundingClientRect?.();
  if(bounds?.width&&bounds.left>window.innerWidth-bounds.right){
   box.style.left='10px';box.style.right='auto';
  }
  box.setAttribute('role','status');box.setAttribute('aria-atomic','true');
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const size=Math.max(1,Math.min(7,Math.floor((window.innerHeight-90)/48)));
  const pages=Math.ceil(rows.length/size);
  let timer;
  function hide(){
   clearTimeout(timer);box.remove();
   if(dismiss===hide)dismiss=null;
  }
  dismiss=hide;
  function page(i){
   if(dismiss!==hide)return;
   if(a!==p||activeCharacterSlot!==slot||!started||window.leafLoading||
      i&&!['character','inventory'].includes(menuOpen))return hide();
   const header=make('strong','display:flex;align-items:center;gap:8px;color:'+accent+';font-size:14px;padding-bottom:4px',
    (gain&&loss?'세트 교체':gain?'세트 효과 발동':loss?'세트 효과 해제':title)+(pages>1?'   '+(i+1)+' / '+pages:''));
   box.replaceChildren(header);
   for(const row of rows.slice(i*size,(i+1)*size)){
    const stat=row.kind==='stat',color=row.gain?'#92ffd0':'#ffb197';
    const line=make('div','border-top:1px solid #ffffff1a;padding:4px 0;'+(stat?'display:flex;justify-content:space-between;gap:4px;flex-wrap:wrap':''));
    line.append(make('span',stat?'':'display:block;color:'+color,(stat?'':row.gain?'✦ ':'− ')+row.label),
     make('b','display:block;font-variant-numeric:tabular-nums;color:'+(stat?color:'#fff3cd'),row.text));
    box.append(line);
   }
   if(!i)document.body.append(box);
   if(!reduced){
    box.animate?.([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:170});
    if(!i&&gain){
     const leaf=make('i','display:block;flex:none;width:7px;height:7px;background:#ffe38a;transform:rotate(45deg);box-shadow:-5px 0 #aaef9d,0 5px #60c897; margin:0 5px');
     header.prepend(leaf);
     leaf.animate?.([{transform:'rotate(-45deg) scale(.3)'},{transform:'rotate(55deg) scale(1.35)',offset:.65},{transform:'rotate(45deg)'}],{duration:440});
     header.animate?.([{textShadow:'none'},{textShadow:'0 0 10px #ffd656',offset:.4},{textShadow:'none'}],{duration:780});
    }
   }
   timer=setTimeout(()=>i+1<pages?page(i+1):hide(),Math.min(5400,2350+Math.min(size,rows.length-i*size)*440));
  }
  page(0);
  if(gain)try{play('heroic')}catch{}
 }
 function watch(a,slot){
  let before;
  try{before=snapshot(a,slot)}catch{return}
  if(!before)return;
  return title=>{
   try{present(changes(before,snapshot(a,slot)).filter(row=>row.kind!=='stat'),title,a,slot)}catch{dismiss?.()}
  };
 }
 return Object.freeze({play,trade,forge,option,watch,snapshot,changes});
})();
