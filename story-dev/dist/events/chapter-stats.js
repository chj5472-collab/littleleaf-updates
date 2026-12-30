'use strict';

const STAT_LABELS={strength:'힘',dexterity:'민첩',intelligence:'지능',vigor:'체력',spirit:'정신'};
const JOB_PRIMARY={warrior:'strength',water:'strength',archer:'dexterity',mage:'intelligence',fighter:'strength'};
const statBudget=()=>(mainStat()?Math.max(0,p.level-10)*3:0)+(p.story?.trainingPoint?1:0);
const mainStat=()=>JOB_PRIMARY[p.job]??null;
const spentStats=()=>Object.values(p.stats).reduce((sum,value)=>sum+value,0);
const availableStats=()=>statBudget()-spentStats();
const statValue=id=>(p.stats?.[id]??0);

function initializeStats(){
 const saved=p.stats;
 p.stats=Object.fromEntries(Object.keys(STAT_LABELS).map(id=>
  [id,Math.max(0,Math.floor(Number(saved?.[id])||0))]));
 if(spentStats()>statBudget()){
  for(const id of Object.keys(STAT_LABELS))p.stats[id]=0;
 }
}

function investStat(id,count=1){
 if(!started||menuOpen!=='character'||!Object.hasOwn(STAT_LABELS,id)||availableStats()<=0)return false;
 if(id!==mainStat()&&id!=='vigor'&&id!=='spirit')return false;
 const hp=maxHP(),mp=maxMP();
 if(!Number.isInteger(count)||count<1||count>availableStats())return false;
 p.stats[id]+=count;
 p.hp=Math.min(maxHP(),p.hp+maxHP()-hp);
 p.mp=Math.min(maxMP(),p.mp+maxMP()-mp);
 save();
 refreshCharacter();
 hud();
 return true;
}

function renderStatAllocation(details){
 const table=document.createElement('section');
 table.className='stat-board';
 const header=document.createElement('div');
 header.className='stat-board-header';
 const title=document.createElement('h3');
 title.textContent='남은 스탯 포인트 '+availableStats();
 header.append(title);
 table.append(header);
 if(!mainStat()){
  const note=document.createElement('p');
  note.className='window-note';
  note.textContent=p.story?.trainingPoint?(availableStats()?'수련 포인트를 체력이나 정신에 투자하세요.':'레온의 수련 포인트 1점 투자 완료'):'전직 후 11레벨부터 레벨업할 때마다 스탯 포인트를 3점씩 받아요.';
  table.append(note);
  details.append(table);
  return;
 }
 const all=document.createElement('button');
 all.className='invest-button';
 const remaining=availableStats();
 all.textContent='남은 '+remaining+'점 모두 '+STAT_LABELS[mainStat()]+'에 투자';
 all.disabled=!remaining;
 all.onclick=()=>{if(investStat(mainStat(),remaining))$('tabStats').focus();};
 header.append(all);
 for(const [id,label] of Object.entries(STAT_LABELS)){
  const primary=id===mainStat();
  const row=document.createElement('article');
  row.className='gear-row stat-allocation'+(primary?' primary-stat':'');
  const info=document.createElement('div');
  const name=document.createElement('strong');
  name.textContent=label+' '+(statValue(id)+(id==='dexterity'?fighterConditioning()*3:0))+(primary?' · 주스탯':'');
  const preview=document.createElement('small');
  const power=basicPower();
  const bonus=attackPowerMultiplier();
  if(id==='vigor')preview.textContent='최대 HP '+maxHP()+' → '+(maxHP()+5);
  else if(id==='spirit')preview.textContent='최대 MP '+maxMP()+' → '+maxMPWithSpirit(1);
  else if(primary)preview.textContent=(p.job==='mage'?'주문력 ':'공격력 ')+power.toFixed(1)+' → '+(power+.6*bonus).toFixed(1);
  else preview.textContent='이 직업의 주스탯이 아니에요.';
  info.append(name,preview);
  const button=document.createElement('button');
  button.className='invest-button';
  button.textContent='+1';
  button.setAttribute('aria-label',label+' 1포인트 투자');
  button.disabled=availableStats()===0||(!primary&&id!=='vigor'&&id!=='spirit');
  button.onclick=()=>{if(investStat(id))$('tabStats').focus();};
  row.append(info,button);table.append(row);
 }
 details.append(table);
}
