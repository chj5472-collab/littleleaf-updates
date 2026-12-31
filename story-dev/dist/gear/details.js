'use strict';
// Read equipment by UID. No character, shop session or quest is created to inspect an item.
window.LeafItemDetails=({items,ids,read,grade,shopName,prices,glyph,el})=>{
 const stats=[['maxHp','최대 HP',''],['maxMp','최대 MP',''],['defense','방어력',''],['reduce','받는 피해 감소','%'],['haste','공격속도','%'],['attackFlat','공격력',''],['attackPct','공격력','%'],['walkPct','보행 속도','%'],['critChancePct','치명타 확률','%p'],['critDamagePct','치명타 데미지','%']];
 const signed=n=>(n>0?'+':n<0?'−':'')+Math.abs(n);
 const diff=(a,b)=>Math.round((a-b)*1000)/1000;
 const rank=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 const enhancements=new Set(['blade','gloves','boots']);
 // Base-only fallback for an unbound UI test. In the game the same inspector as F8
 // evaluates actual item options, effective caps and future balance changes.
 function values(rows,slot,player={}){
  const gear={version:1,equipped:{},inventory:[]};
  for(const {i,row} of rows){
   const part=items[i].id;
   gear.inventory.push({uid:part,itemId:ids[i],baseRoll:row?.baseRoll,rollVersion:2,enhance:rank(row?.enhance),options:row?.options||[]});
   gear.equipped[part]=part;
  }
  const b=typeof StoryLedger!=='undefined'&&StoryLedger.inspect({gear},slot);
  // A swap never changes the book. A projection with seven slots can look like
  // a new collection milestone to the inspector, so strip its book component.
  const E=window.LeafEquipment;
  const innate={maxHp:E.equippedBase({gear},'shirt'),maxMp:E.equippedBase({gear},'hat'),
   reduce:E.equippedBase({gear},'pants'),haste:E.equippedBase({gear},'gloves')};
  if(b)return {...innate,attackFlat:b.attackFlat,attackPct:b.attackPct-b.book,walkPct:b.walkPct,
   critChancePct:StoryLedger.critChance({gear,critChancePct:player.critChancePct}),
   critDamagePct:StoryLedger.critDamage({gear,critDamagePct:player.critDamagePct})};
  const out={...innate,attackFlat:0,attackPct:0,walkPct:0,critChancePct:E.equippedBase({gear},'cape'),critDamagePct:0};
  for(const {i,row} of rows){
   const crit=window.LeafOptions.critical?.(row?.options);
   if(crit){out.critChancePct+=crit.chance;out.critDamagePct=Math.max(out.critDamagePct,crit.damage)}
   const level=rank(row?.enhance),boost=level<=window.LeafForge.limit?level:0;
   if(i%7===0)out.attackFlat=E.equippedBase({gear},'blade')+boost;
   if(i%7===5)out.walkPct=E.equippedBase({gear},'boots')+boost;
  }
  return out;
 }
 const summary=value=>stats.filter(([key])=>value[key]).map(([key,label,unit])=>
  label+' +'+value[key]+unit).join(' · ')||'추가 효과 없음';
 const change=(label,n,unit,inverse=false)=>({
  text:label+' '+signed(n)+unit,trend:(inverse?n<0:n>0)?'up':'down'
 });
 function source(i,codex=false){
  const sources=[];
  if(i<14)sources.push(shopName(i)+' · '+prices[i]+' 코인');
  if(i===0)sources.push('Lv.3 나만의 작은 검');
  if(i===3)sources.push('작은 언덕 · 로빈의 돌 던지기 수업');
  if(i===14)sources.push('암흑잎의 봉인전 · 첫 처치');
  sources.push('Lv.1~10 모든 사냥터 몬스터');
  return sources.join(' / ');
 }
 function gearFacts(player,i,quality,codex=false){
  const E=window.LeafEquipment;
  return [['착용 직업','모험가 · 모든 1차 직업'],['장착 부위',items[i].label],...(codex?[]:[['등급',grade(i,quality)]]),['착용 레벨','Lv. '+E.levelOf(ids[i]),E.canWear(player,ids[i])?null:'locked']];
 }
 // Sold items no longer have a bag UID. Read the receipt without restoring the item.
 function receipt(player,row){
  const i=ids.indexOf(row?.itemId);
  if(i<0)return null;
  const E=window.LeafEquipment,quality=E.gradeOf(row);
  return {title:items[i].name,quality,tier:quality-1,base:E.intrinsic(row),icon:()=>glyph(i),
   facts:gearFacts(player,i,quality),card:{level:rank(row.enhance),options:row.options||[]}};
 }
 function gear(player,slot,i,uid,showRemoval=false,codex=false){
  const {bag,book}=read(player),part=items[i].id;
  const bagRow=uid==null?null:bag.find(x=>x.uid===uid&&x.i===i);
  if(uid!=null&&!bagRow)return null;
  const asPiece=r=>({i:r.i,row:player.gear.inventory.find(x=>x?.uid===r.uid&&x.itemId===ids[r.i]&&!x.pending)});
  const target=bagRow?asPiece(bagRow):{i},level=rank(target.row?.enhance);
  const worn=bag.filter(x=>x.worn).map(asPiece),old=worn.find(x=>items[x.i].id===part);
  const active=!!bagRow?.worn;
  const actual=old?items[old.i].name+(enhancements.has(part)?' +'+rank(old.row?.enhance):''):
   part==='blade'?(player.story?.id==='farm'&&player.story.hoe?'베론의 호미':'빈손'):'기본 복장';
  const changes=[];
  const removal=active&&showRemoval;
  if((!active||removal)&&!player.job){
   const others=worn.filter(x=>x!==old);
   const before=values(worn,slot,player),after=values(removal?others:[...others,target],slot,player);
   for(const [key,label,unit] of stats){
    const n=diff(after[key],before[key]);
    if(n)changes.push({...change(label,n,unit?'%p':''),
     range:diff(before[key],0)+(unit?'%':'')+' → '+diff(after[key],0)+(unit?'%':'')});
   }
  }
  const count=bag.filter(x=>x.i===i).length;
  const equipped=active?'현재 착용 중':player.job?(window.LeafFirstJob?.eligible(player)?'모험가 장비 · 1차 직업 착용 가능':'현재 직업 착용 불가'):
   '실제 착용　'+actual+(old?' · '+summary(values([old],slot)):'');
  const note=changes.length||player.job?'':removal?'해제 시 능력치 변화 없음':active?'':'교체 시 능력치 변화 없음';
  const E=window.LeafEquipment,best=codex&&E.bestGrade(player.gear,ids[i]);
  const quality=best||E.gradeOf(target.row);
  const base=codex?null:E.intrinsic(target.row||{itemId:ids[i]});
  const tag=codex?items[i].label:grade(i,quality)+' · '+items[i].label;
  const value=values([target],slot);
  const stage=level||enhancements.has(part)?'강화 +'+level:
   stats.some(([key])=>value[key])?'옵션 적용':'외형 · 도감용';
  const detail=summary(value),option=window.LeafOptions.describe(target.row?.options);
  const card=base?{level,options:target.row?.options||[],stock:uid==null}:null;
  return {card,title:items[i].name,required:E.levelOf(ids[i]),usable:E.canWear(player,ids[i]),base,quality,tag,stage:codex?null:stage,detail,option:codex?null:option,source:source(i,codex),equipped,changes,note,removal,gearTotals:true,
   facts:gearFacts(player,i,quality,codex),
   meta:'보유 '+count+'개 · 도감 '+(book.has(ids[i])?'등록':'미등록'),
   icon:()=>glyph(i),tier:quality-1};
 }
 function job(item,current,worn,armor=false,jobName='현재 직업'){
  const stats=[['atk','공격력',''],['def','방어력',''],['mp','최대 MP',''],['pierce','관통','마리'],
   ['interval','기본 간격','초'],['range','사거리','']];
  const values=stats.filter(([key])=>Number.isFinite(item[key])).map(([key,label,unit])=>({label,value:item[key],unit}));
  return {title:item.name,quality:1,base:values[0],card:{level:0,options:[],extra:values.slice(1)},
   facts:[['착용 직업',jobName],['장착 부위',armor?'상의':'무기'],['착용 레벨','Lv. 10']]};
 }
 // Display facts in a shared structure without modifying inventory or stat data.
 function facts(info){
  const grid=el('div','ll-detail-facts');
  for(const [label,value,tone] of info.facts||[]){
   if(value==null||value==='')continue;
   const row=el('div','ll-detail-fact');
   if(tone)row.dataset.gearTone=tone;
   row.append(el('span','ll-fact-label',label),el('strong','ll-fact-value',String(value)));grid.append(row);
  }
  if(info.base){
   const row=el('div','ll-detail-fact ll-innate');
   row.style.color=info.base.color;
   row.append(el('span','ll-fact-label','고유 옵션'),el('strong','ll-fact-value',info.base.text));
   grid.append(row);
  }
  return grid;
 }
 function panel(data){
  const box=el('section','ll-detail-panel');
  if(data.card){
   box.classList.add('ll-equipment-panel');
   box.style.setProperty('--trim',window.LeafEquipment.gradeColors[data.quality-1]);
   renderCard(box,data);
   return box;
  }
  box.append(el('strong','ll-detail-title',data.title||'장비 상세'));
  if(data.tag)box.append(el('small','ll-detail-tag',data.tag));
  if(data.facts?.length)box.append(facts(data));
  if(data.detail)box.append(el('div','ll-detail-effect',data.detail));
  if(data.equipped)box.append(compare(data));
  if(data.source)box.append(el('div','ll-detail-source','획득　'+data.source));
  if(data.meta)box.append(el('small','ll-detail-note',data.meta));
  return box;
 }
 function compare(info){
  const block=el('div','ll-diff');
  block.append(el('span','ll-current',info.equipped));
  if(info.note)block.append(el('span','ll-equal',info.note));
  if(info.changes.length){
   const row=el('div','ll-deltas');
   row.append(el('span','ll-change-label',(info.removal?'해제 시':'교체 시')+(info.gearTotals?' · 도감 제외':'')));
   for(const {trend,text,range} of info.changes){
    const line=el('div','ll-change-row');
    line.append(el('strong','ll-'+trend,text),el('span','ll-range',range));
    row.append(line);
   }
   block.append(row);
  }
  return block;
 }
 const tip=el('aside','ll-gear-tip');
 tip.id='ll-item-tooltip';tip.hidden=true;tip.setAttribute('role','tooltip');
 let visible=null,press=null,lastTap=null;
 function cancelPress(){
  if(press)window.clearTimeout(press.timer);
  press=null;
 }
 function hide(){
  cancelPress();
  if(!visible)return;
  const {cell,title,shield}=visible;visible=null;
  tip.hidden=true;tip.remove();shield?.remove();
  cell.title=title;cell.removeAttribute('aria-describedby');
 }
 function place(rect,width,height,vw,vh){
  const pad=8,gap=10;
  let x=rect.right+gap,y=rect.top;
  if(x+width+pad>vw){
   x=rect.left-gap-width;
   if(x<pad){
    x=(vw-width)/2;
    y=rect.bottom+gap+height+pad<=vh?rect.bottom+gap:rect.top-gap-height;
   }
  }
  return {left:Math.max(pad,Math.min(x,vw-width-pad)),top:Math.max(pad,Math.min(y,vh-height-pad))};
 }
 function position(rect){
  const pos=place(rect,visible.width,visible.height,window.innerWidth,window.innerHeight);
  tip.style.left=pos.left+'px';tip.style.top=pos.top+'px';
 }
 function follow({clientX:x,clientY:y}){
  position({left:x,right:x,top:y,bottom:y});
 }
 function abilityRows(base,{options,extra=[]}){
  const block=el('div','ll-tip-stats');
  block.append(el('strong','ll-stat-heading','능력치'));
  function add(group,label,value,color){
   const row=el('div','ll-stat-row');
   if(color)row.style.color=color;
   row.append(el('span','ll-stat-group',group),el('span','ll-stat-name',label),el('strong','ll-stat-value',value));
   block.append(row);
  }
  for(const [i,stat] of [base,...extra].filter(Boolean).entries())
   add(i?'':'고유 옵션',stat.label,signed(stat.value)+stat.unit,stat.color);
  let group='추가 옵션';
  for(const option of options){
   const crit=window.LeafOptions.critical([option]);
   if(crit){
    add(group,'치명타 확률',signed(crit.chance)+'%');
    add('','치명타 데미지',signed(crit.damage)+'%');
   }else{
    let known=false;
    for(const [key,label,unit] of stats){
     const n=option?.[key];
     if(!Number.isFinite(n)||n<=0)continue;
     add(group,key==='attackFlat'?'고정 공격력':label,signed(n)+unit);
     known=true;group='';
    }
    if(!known)continue;
   }
   group='';
  }
  return block;
 }
 function renderCard(target,data){
  const line=el('div','ll-tip-top'),title=el('div','ll-tip-caption'),level=data.card.level;
  if(data.icon)line.append(data.icon());
  title.append(el('strong','ll-tip-name',data.title+(level?' (+'+level+')':'')));
  line.append(title,el('strong','ll-tip-grade',data.rarity||window.LeafEquipment.gradeNames[data.quality-1]));
  target.replaceChildren(line,facts({facts:data.facts.filter(([label])=>label!=='등급')}),abilityRows(data.base,data.card));
 }
 function show(cell,data,pin,event){
  if(!data)return;
  hide();
  const dialog=cell.closest('dialog[open]');
  const shop=dialog?.matches('.ll-shop')&&!pin;
  // Translated, zoomed floating dialogs establish their own fixed coordinate space.
  // Keep viewport coordinates outside them, but stay inside native modal dialogs.
  const floating=shop&&dialog.dataset.leafFloat!==undefined;
  const host=floating?document.body:dialog||document.body;
  tip.dataset.shopHover=String(!!floating);
  const shield=pin?el('div','ll-tip-shield'):null;
  // Some touch browsers retarget the click that ends a hold to the new
  // shield or to a button under the finger. Require a new press or keyboard click.
  let armed=false;
  tip.onpointerdown=null;
  if(shield){
   shield.onpointerdown=tip.onpointerdown=()=>{armed=true};
   shield.onclick=e=>{e.preventDefault();e.stopPropagation();if(armed||!e.detail)hide()};
   shield.oncontextmenu=e=>e.preventDefault();
   host.append(shield);
  }
  visible={cell,title:cell.title,shield};cell.title='';
  cell.setAttribute('aria-describedby',tip.id);
  tip.dataset.tier=String(data.tier??0);
  if(data.quality)tip.style.setProperty('--trim',window.LeafEquipment.gradeColors[data.quality-1]);
  else tip.style.removeProperty('--trim');
  tip.style.borderColor=data.quality?'var(--trim)':'';tip.dataset.pinned=String(pin);
  cell.readBadge?.();
  if(data.card)renderCard(tip,data);
  else{
   const line=el('div','ll-tip-top'),title=el('div','ll-tip-caption');
   if(data.icon)line.append(data.icon());
   title.append(el('strong','ll-tip-name',data.title),el('small','ll-tip-type',[data.tag,data.stage].filter(Boolean).join(' · ')));
   line.append(title);tip.replaceChildren(line);
   if(data.facts?.length)tip.append(facts(data));
   if(data.detail)tip.append(el('div','ll-tip-effect',data.detail));
   if(data.option?.rank){
    const o=data.option,line=el('div','lo-detail',(o.critical?o.label+' 치명타 옵션':o.label+' 옵션 포함 · '+o.text)+(o.protected?' · 판매 보호':''));
    line.dataset.rank=String(o.rank);tip.append(line);
    if(o.critical)tip.append(el('small','ll-tip-meta','치명타 확률은 합산 · 추가 피해는 최고값만 적용'));
   }
   if(data.equipped)tip.append(compare(data));
   if(data.source)tip.append(el('div','ll-tip-source','획득　'+data.source));
   if(data.meta)tip.append(el('small','ll-tip-meta',data.meta));
  }
  const hint=[pin&&cell.inspectSale?'':pin?data.help?.replace('더블 클릭으로','두 번 눌러'):data.help,
   pin?'바깥을 눌러 닫기':''].filter(Boolean).join(' · ');
  if(hint)tip.append(el('div','ll-tip-help',hint));
  if(pin&&cell.inspectSale)tip.append(cell.inspectSale());
  if(pin&&cell.manage){
   const manage=el('button','ll-button','장비 관리');manage.type='button';
   manage.onclick=e=>{hide();cell.manage(e)};
   tip.append(manage);
  }
  if(pin)for(const button of tip.querySelectorAll('button')){
   const action=button.onclick;
   button.onclick=e=>{if(button.isConnected&&(armed||!e?.detail))action(e)};
  }
  host.append(tip);tip.hidden=false;tip.scrollTop=0;
  visible.width=tip.offsetWidth;visible.height=tip.offsetHeight;
  visible.follow=shop&&Number.isFinite(event?.clientX)&&Number.isFinite(event?.clientY);
  if(visible.follow)follow(event);
  else position(cell.getBoundingClientRect());
 }
 // Ignore the compatibility click after a hold, even when the pointer has already lifted.
 // Do not capture or prevent the initial touch, so a vertical swipe still scrolls the bag.
 function attach(cell,active,info,select){
  cell.dataset.itemInfo='';
  const enabled=(inspect=false)=>cell.isConnected&&active(inspect);
  const open=(pin,event)=>{if(enabled(pin))show(cell,info(),pin,event)};
  let suppress=false,touch=false,doubleTap=false;
  const original=cell.onclick,double=cell.ondblclick;
  const protect=fn=>function(e){
   if(suppress||!enabled()){e?.preventDefault?.();e?.stopPropagation?.();return}
   if(visible?.cell===cell)hide();
   // Wait for click to commit a double tap so a refreshed slot cannot
   // receive the compatibility click meant for a button that just vanished.
   if(touch&&double&&e){
    if(fn===double)return;
    if(!doubleTap){select?.();return}
    suppress=true;
    return original.call(this);
   }
   return fn.call(this,e);
  };
  if(original)cell.onclick=protect(original);
  if(double)cell.ondblclick=protect(double);
  cell.onmouseenter=e=>{
   if(!suppress&&!press&&!visible?.shield&&!e?.sourceCapabilities?.firesTouchEvents)open(false,e);
  };
  cell.onfocus=()=>{if(!suppress&&!press&&!visible?.shield&&cell.matches(':focus-visible'))open(false)};
  cell.onmouseleave=cell.onblur=()=>{if(visible?.cell===cell&&!visible.shield)hide()};
  cell.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){suppress=touch=false;lastTap=null}};
  cell.onpointerdown=e=>{
   hide();suppress=false;doubleTap=false;
   touch=e.pointerType==='touch'||e.pointerType==='pen';
   if(!touch||lastTap?.cell!==cell)lastTap=null;
   if(e.pointerType==='mouse'||e.isPrimary===false||e.button!==0||!enabled())return;
   const token=press={cell,id:e.pointerId,x:e.clientX,y:e.clientY};
   token.timer=window.setTimeout(()=>{
    if(press!==token)return;
    press=null;lastTap=null;suppress=true;open(true);
   },450);
  };
  const matches=e=>press?.cell===cell&&press.id===e.pointerId;
  cell.onpointermove=e=>{
   if(visible?.cell===cell&&visible.follow&&e.pointerType==='mouse')follow(e);
   if(matches(e)&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10){
    lastTap=null;suppress=true;cancelPress();
   }
  };
  cell.onpointercancel=e=>{if(matches(e)){lastTap=null;suppress=true;cancelPress()}};
  cell.onpointerup=e=>{
   if(!matches(e))return;
   cancelPress();
   // Some touch browsers never dispatch dblclick.
   if(!touch||!double||!enabled())return;
   if(lastTap?.cell===cell&&e.timeStamp-lastTap.at<=350){
    lastTap=null;doubleTap=true;
   }else lastTap={cell,at:e.timeStamp};
  };
  cell.oncontextmenu=e=>{if(e.pointerType!=='mouse'||suppress||press)e.preventDefault()};
 }
 window.addEventListener('resize',hide);
 window.addEventListener('blur',hide);
 window.addEventListener('scroll',e=>{if(e.target!==tip)hide()},true);
 window.addEventListener('keydown',e=>{
  if(!visible&&!press)return;
  const pinned=visible?.shield;
  hide();
  if(pinned&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 function setBase(start,width,slot){
  const rows=Array.from({length:width},(_,j)=>({i:start+j}));
  const {attackFlat,walkPct}=values(rows,slot);
  return '기본 공격력 +'+attackFlat+' · 이동속도 +'+walkPct+'%';
 }
 return Object.freeze({gear,receipt,job,compare,facts,panel,attach,hide,setBase});
};
