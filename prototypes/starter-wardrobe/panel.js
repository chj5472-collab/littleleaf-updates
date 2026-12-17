// Test dialogs and sample data stay separate from the motion viewer.
(() => {
  'use strict';
  const $=id=>document.getElementById(id), G=window.LeafGear, E=window.LeafEquipment;
  const dialog=$('lab'), pages=['hunt','duncan','camp','knife','catalog','compare'];
  const scenes=['베론의 농장','작은 언덕','바람이 머무는 숲','레온의 수련장',
    '햇살 버섯숲','별빛 수정숲','오염된 수정 동굴'];
  const mobs={grass_slime:'풀방울',mushroom_slime:'버섯방울',
    crystal_slime:'수정방울',corrupted_crystal_slime:'타락한 수정방울'};
  const make=()=>createEquipmentLab(E,createStoryEquipmentLink,{capacity:14,player:{coins:200}});
  let s=make(), sampleCount=28;
  const name=i=>G.items[i].name;
  const write=(id,value)=>$(id).textContent=value;
  function el(tag,text='') {
    const node=document.createElement(tag);
    if (text) node.textContent=text;
    return node;
  }
  function icon(i) {
    const canvas=el('canvas');
    canvas.width=canvas.height=96;
    canvas.setAttribute('aria-hidden','true');
    G.icon(canvas.getContext('2d'),G.items[i]);
    return canvas;
  }
  function button(text,fn,disabled=false) {
    const b=el('button',text);
    b.disabled=disabled;
    b.onclick=fn;
    return b;
  }
  function row(i,...actions) {
    const item=el('div'), copy=el('div'), effect=s.stats[E.allIds[i]];
    const label=i===0?'공격력 +4':i===7||i===14?'공격력 +6':effect?.attackPct?'공격력 +1%':effect?.walkPct?'보행 +1%':G.items[i].label;
    item.className='labRow';
    copy.replaceChildren(el('strong',name(i)),el('small',(i>=14?'사냥':i>=7?'고급':'일반')+' · '+label));
    item.replaceChildren(icon(i),copy,...actions);
    return item;
  }
  function route() {
    const r=s.routes[+$('labRoute').value], index=E.allIds.indexOf(r.itemId);
    write('labMonster',mobs[r.monsterId]+' · 장비 '+Math.round(100*r.chance)+'% · 코인 '+r.low+'~'+r.high);
    $('labLootIcon').replaceChildren(icon(index));
    write('labLoot',name(index));
  }
  function hunt(n,source='story') {
    const index=+$('labRoute').value;
    const result=s.hunt(index,n,source);
    const amount=result.bag+result.pending;
    const loot=amount?name(E.allIds.indexOf(s.routes[index].itemId))+' '+amount+'개':'장비 없음';
    refresh((source==='debug'?'F8 소환':n+'마리 처치')+' · 코인 +'+result.coins+' · '+loot+
      (result.pending?' (대기 '+result.pending+'개)':''));
  }
  function shop() {
    write('labShopName',s.page==='camp'?'모닥불 야영지 · 고급':'던컨의 대장간 · 일반');
    $('labStock').replaceChildren(...s.stock[s.page].map(i=>row(i,button(s.prices[i]+' 코인 구매',()=>{
      const item=s.purchase(i);
      refresh(item?name(i)+' 구매 완료':s.model.p.coins<s.prices[i]?'코인이 부족해요.':'가방을 한 칸 비워 주세요.');
    }))));
  }
  function bag() {
    const {model:m,gear:g}=s, items=m.bag(), pending=m.pending();
    const full=items.length>=m.capacity;
    write('labBagSize',items.length+' / '+m.capacity);
    const lines=items.map(({uid,itemId})=>{
      const i=E.allIds.indexOf(itemId),part=E.slots[i%7], worn=g.equipped[part]===uid;
      const reward=uid===s.lessonUid;
      const wear=button(worn?'해제':reward?'실습 착용':'착용',()=>{
        if (worn) m.unequip(part); else s.manualEquip(uid);
        const message=reward && !s.lessonUid?'퀘스트로 받은 무쇠 단검을 직접 착용했어요. 수업 완료!':
          s.lessonUid && i===0?'수업을 마치려면 실습 착용을 눌러 주세요.':name(i)+(worn?' 해제':' 착용');
        refresh(message);
      },!!m.p.job && !worn);
      wear.setAttribute('aria-pressed',String(worn));
      const sell=button('판매 '+s.resale(i),()=>{
        if (s.sell(uid)) refresh(name(i)+' 판매 · 코인 +'+s.resale(i));
      },worn || reward);
      sell.title=reward?'직접 착용 수업을 먼저 마치세요.':worn?'착용을 해제한 뒤 판매하세요.':name(i)+' 판매';
      const line=row(i,wear,sell);
      if (worn) line.className+=' worn';
      return line;
    });
    if (!lines.length) {
      const empty=el('div');
      empty.className='bagEmpty';
      empty.replaceChildren(icon(1),el('strong','아직 가방이 비어 있어요.'),el('small','사냥하거나 상점에서 장비를 구해 보세요.'));
      lines.push(empty);
    }
    $('labBag').replaceChildren(...lines);
    const practice=$('practice').getAttribute('aria-pressed')==='true';
    $('labPreview').disabled=practice || !!m.p.job;
    write('labPreview',practice?'Lv.3 실습 종료 후 미리보기':m.p.job?'모험가로 돌아가면 미리보기 가능':'남녀 착용 모습 보기');
    write('labQueue','수령 대기 '+pending.length+'개');
    $('labCollect').disabled=full || !pending.length;
  }
  function sample() {
    const {attackPct,walkPct}=s.sample(sampleCount,$('labCap').checked);
    write('labResult',sampleCount+'종 · 공격력 +'+attackPct+'% · 보행 +'+walkPct+'%');
    Array.from($('labSteps').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i*7===sampleCount)));
  }
  function book() {
    write('labCount',s.gear.collection.length+' / '+E.allIds.length);
    $('labBook').replaceChildren(...E.allIds.map((id,i)=>{
      const owned=s.gear.collection.includes(id), stamp=el('span');
      stamp.title=name(i)+(owned?' · 등록':' · 미등록');
      stamp.setAttribute('aria-label',stamp.title);
      stamp.setAttribute('role','img');
      stamp.className=owned?'registered':'';
      stamp.replaceChildren(icon(i));
      return stamp;
    }));
    const job=!!s.model.p.job;
    $('labJob').disabled=!!s.lessonUid;
    write('labJob',s.lessonUid?'단검 실습 완료 후 전직 가능':job?'모험가로 돌아가기':'전직 후 능력치 보기');
    $('labJob').setAttribute('aria-pressed',String(job));
    sample();
  }
  function refresh(message) {
    const {model:m,gear:g,link,page}=s;
    const bonus=link.bonus(m.slot,m.p.job);
    write('labCoins',m.p.coins);
    write('labAtk','+'+bonus.attackFlat);
    write('labPct','+'+bonus.attackPct+'%');
    write('labWalk','+'+bonus.walkPct+'%');
    write('labBonus','+'+E.milestone(g.collection.length)+'%');
    write('labGranted',s.lessonUid?'실습 착용을 눌러 주세요':g.claimed['story.knife']?'무쇠 단검 지급 완료':'무쇠 단검 미지급');
    write('labStatus',(m.p.job?'전직 후 · 착용 효과 중지':'모험가')+' · 비교 수업 '+(s.compared?'완료':'미완료'));
    if (page==='catalog') book();
    if (page==='hunt') route();
    if (s.stock[page]) shop();
    bag();
    if (message!==undefined) write('labMessage',message);
  }
  function show(page,message) {
    const cancel=s.page==='compare';
    if (s.page===page) return;
    if (s.page) s.close();
    if (!s.open(page)) return;
    for (const key of pages) $('go-'+key).setAttribute('aria-pressed',String(key===page));
    const tab=s.stock[page]?'shop':page;
    for (const key of ['hunt','shop','knife','catalog','compare']) $('tab-'+key).hidden=key!==tab;
    refresh(message ?? (cancel?'비교를 취소했어요.':({
      hunt:'보스는 장비를 1개씩 확정 드롭해요.',shop:'코인과 가방은 두 상점이 함께 사용해요.',
      knife:'구매와 퀘스트 지급은 따로 기록돼요.',catalog:'도감 공격력은 상단의 공격력 보너스에 포함돼요.',
      compare:'비교를 확인하거나 뒤로가기를 누르세요.'
    })[tab]));
  }
  function grant(backfill) {
    let result;
    if (backfill) {
      const history={knife:{xp:0,coins:0}};
      const stories={valid:{history},none:{},debug:{force:true}};
      result=s.backfill(stories[$('labReceipt').value]);
    } else {
      if (s.model.p.job) return refresh('도감에서 모험가로 돌아온 뒤 실습을 시작하세요.');
      const prior=s.gear.claimed['story.knife'];
      const {status:report}=s.startKnife();
      result=report==='pass'?(prior?'alreadyGranted':'granted'):'retry';
    }
    refresh(({granted:'무쇠 단검 1개를 받았어요. 가방에서 직접 착용하세요.',
      alreadyGranted:'이미 받은 보상이에요. 판매해도 다시 지급되지 않아요.',
      ineligible:'정상 완료 영수증이 없어 지급을 보류했어요.',
      retry:'가방을 한 칸 비우고 지급 버튼을 다시 눌러 주세요.'})[result]);
  }
  function exit() {
    s.close();
    dialog.close();
  }
  for (const page of pages) $('go-'+page).onclick=()=>show(page);
  s.routes.forEach((r,i)=>{
    const option=el('option','Lv.'+r.dropLevel+' · '+scenes[i]+(r.boss?' (보스)':''));
    option.value=String(i);
    $('labRoute').appendChild(option);
  });
  $('labRoute').value='6';
  $('labRoute').onchange=()=>{route();write('labMessage','선택한 지역에서 처치할 수를 눌러 보세요.')};
  $('huntOne').onclick=()=>hunt(1);
  $('huntTen').onclick=()=>hunt(10);
  $('huntDebug').onclick=()=>hunt(1,'debug');
  $('labCollect').onclick=()=>refresh('대기 중인 장비 '+s.model.collectPending().length+'개를 받았어요.');
  $('questGrant').onclick=()=>grant(false);
  $('labBackfill').onclick=()=>grant(true);
  $('labJob').onclick=()=>{
    const p=s.model.p;
    p.job=p.job?null:'preview';
    refresh(p.job?'전직 후에는 도감 공격력만 유지돼요.':'모험가의 착용 효과를 복원했어요.');
  };
  for (const n of [0,7,14,21,28]) $('labSteps').appendChild(button(n+'종',()=>{sampleCount=n;sample()}));
  $('labCap').onchange=sample;
  $('labBack').onclick=()=>show('hunt');
  $('labConfirm').onclick=()=>{
    s.close(true);
    show('hunt','레온의 장비 비교 수업을 완료했어요.');
  };
  $('labReset').onclick=()=>{
    s.dispose();s=make();sampleCount=28;
    $('labCap').checked=false;$('labReceipt').value='valid';$('labRoute').value='6';
    show('hunt','빈 가방과 200코인으로 다시 시작해요.');
  };
  $('labPreview').onclick=()=>{
    if ($('labPreview').disabled) return;
    exit();
    dialog.dispatchEvent(new CustomEvent('preview-outfit',{detail:s.model.visualMask()}));
  };
  $('labClose').onclick=exit;
  dialog.oncancel=e=>{e.preventDefault();exit()};
  dialog.onclick=e=>{if (e.target===dialog) exit()};
  dialog.onclose=()=>{if (!dialog.open) s.close()};
  $('labOpen').onclick=()=>{
    show('hunt');
    dialog.showModal();
    dialog.scrollTop=0;
  };
  G.ready().then(()=>{
    $('labKnifeIcon').replaceChildren(icon(0));
    $('labExampleIcon').replaceChildren(icon(0));
    $('labOpen').disabled=false;
  }).catch(error=>console.error(error));
})();
