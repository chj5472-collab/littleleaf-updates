const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const base=path.resolve('.'),f=path.join(base,'LittleLeaf-Oaths-f363c775.html');
const rows=[
 ['mage','마법사','아르카나','물에 번진 내 이름','기록사 이나','세라의 서재','물 위의 두 획','거울에 비친 이름','되찾은 이름','세라와의 약속','지팡이'],
 ['archer','궁수','솔바람 초소','세 번 울고 멎은 새','초소장 자작','리안의 관측대','세 번 울린 신호','긴 갈대피리','짧은 답신','리안과 검은 잎','단궁'],
 ['fighter','격투가','청운도','주먹을 펴는 법','도공 봄이','단의 수련당','손가락에 힘 빼기','한 번의 숨','방석에 내려놓은 아이','단에게 돌아가기','권갑 붕대']
];
const img=name=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(base,name+'.jpg')).toString('base64');
let panels='';
for(let [i,[key,role,town,quest,citizen,hall,one,two,three,pledge,weapon]] of rows.entries()){
 const h='closing56/'+key+'-';
 const shots=[
  [h+'welcome','광장',citizen],[h+(i===2?'mark-3-2':i===1?'mark-1-1':'mark-3-1'),hall,i===1?one:three],[h+'changed','1차 전직',role+' · '+weapon],
  [h+'oath','선착장',quest],[h+'teacher','교관',hall],
  [h+(i===1?'mark-2-1':'mark-1-1'),'시험',i===1?two:one],
  [h+(i===1?'mark-3-1':'mark-2-1'),'시험',i===1?three:two],
  [h+'resumed-trial','재접속','마친 과제 확인'],[h+'pledge','서약',pledge],[h+'first-offer','광장',citizen+'의 첫 의뢰'],[h+'1280-0','첫 맹세',quest],[h+'1280-1','첫 맹세',citizen],[h+'1280-2','첫 맹세',hall],[h+'1280-3','첫 맹세',pledge],[h+'returned','귀환서',town+'의 샘']
 ];
 const group=shots.map(([file,title,label],k)=>'<button type="button" data-id="'+k+'" aria-label="'+town+' '+label+' 확대"><img alt="'+label+'" src="'+img(file)+'"><span><b>'+title+'</b>'+label+'</span></button>');
 panels+='<section><h2><small>0'+(i+1)+'　'+role+'</small>'+town+' · '+quest+'</h2><div class="main">'+group.slice(0,3).join('')+'</div><details><summary>선착장부터 교관의 서약, 첫 의뢰와 귀환까지 12장 더 보기</summary><div class="more">'+group.slice(3).join('')+'</div></details></section>';
}
let head=`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>리틀리프 · 첫 서약</title><style>
*{box-sizing:border-box}html{color-scheme:dark}body{margin:auto;padding:24px 3vw 40px;max-width:1800px;background:#0b1e1d;color:#fff7d8;font-family:"Malgun Gothic","Noto Sans CJK KR",sans-serif;word-break:keep-all}header{border-bottom:1px solid #466557;padding-bottom:19px;display:flex;justify-content:space-between;gap:8px;align-items:end;flex-wrap:wrap}header div{font-size:12px;letter-spacing:.14em;color:#edd08c;font-weight:700}h1,h2{font-family:"Noto Serif CJK KR",serif;margin:5px 0 0}h1{font-size:clamp(23px,2.2vw,37px)}p{font-size:14px;color:#c5dbcc;line-height:1.7;margin:0}section{margin:24px 0 32px}h2{display:flex;gap:14px;align-items:center;font-size:23px;margin-bottom:12px}small{font:600 13px "Malgun Gothic",sans-serif;color:#eac984;letter-spacing:.08em}.main,.more{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.more{grid-template-columns:repeat(4,minmax(0,1fr));margin-top:12px}
button,summary{cursor:pointer;font:inherit;color:inherit}button{padding:0;background:#14302c;border:1px solid #47685d;text-align:left;overflow:hidden;border-radius:5px;align-self:start}button:hover,button:focus-visible{border-color:#f0c579;outline-offset:3px}img{display:block;width:100%;height:auto}button img{aspect-ratio:16/9;object-fit:contain;background:#091a18}span{display:block;padding:10px 11px;font-size:13px;line-height:1.55}b{color:#ebca88;margin-right:10px}summary{font-size:13px;color:#afcbbb;margin:10px 0;display:list-item;width:fit-content}summary:hover{color:#fff}dialog{border:1px solid #b49861;background:#102a27;color:#fff1cf;padding:0;max-height:100dvh;width:fit-content;max-width:98vw;border-radius:5px}dialog::backdrop{background:#031310ed}dialog img{width:auto;max-width:97vw;max-height:calc(98dvh - 64px);margin:auto}nav{display:flex;align-items:center;padding:9px;gap:8px}nav span{flex:1;padding:0;font-size:14px}nav button{padding:6px 13px;text-align:center;font-size:14px}footer{border-top:1px solid #486256;padding-top:15px}
@media(max-width:840px){.main,.more{grid-template-columns:1fr}body{padding:20px 4vw}nav{gap:4px}nav button{padding:5px 9px}nav span{font-size:12px}}
</style><header><div>LITTLE LEAF　·　DEV f363c775<h1>세 도시에서 치르는 첫 전직</h1></div><p>화면을 누르면 크게 볼 수 있어요. 좌우 방향키로 넘기고 Esc로 닫으세요.</p></header>`;
const end=`<footer><p>선착장 왼쪽에 있는 광장으로 가서 주민을 만나세요. 교관은 광장 오른쪽 문 너머에서 기다립니다. 포탈은 ↓, 대화와 시험은 Space를 사용합니다.</p><p>10레벨 모험가의 임시 저장으로 진행한 개발판 화면입니다. 재접속 장면은 첫 과제를 끝내고 캐릭터를 다시 불러온 직후입니다.</p></footer>
<dialog aria-label="게임 화면 확대"><img alt=""><nav><span></span><button id="prev" aria-label="이전 화면">←</button><button id="next" aria-label="다음 화면">→</button><button id="exit">닫기</button></nav></dialog>
<script>
const modal=document.querySelector('dialog'),big=modal.querySelector('img'),label=modal.querySelector('span');
let group=[],pos=0;
function move(d){pos=(pos+group.length+d)%group.length;const button=group[pos],pic=button.querySelector('img');big.src=pic.src;big.alt=pic.alt;label.textContent=button.closest('section').querySelector('h2').lastChild.textContent+'　·　'+(pic.alt.startsWith(button.closest('section').querySelector('h2').lastChild.textContent)?pic.alt.slice(button.closest('section').querySelector('h2').lastChild.textContent.length).replace(/^[\s·]*/,''):pic.alt)+'　'+(pos+1)+' / '+group.length}
document.querySelectorAll('section button').forEach(button=>button.onclick=()=>{group=Array.from(document.querySelectorAll('section button')).filter(b=>b.getClientRects().length);pos=group.indexOf(button);move(0);modal.showModal()});
document.getElementById('exit').onclick=()=>modal.close();
document.getElementById('prev').onclick=()=>move(-1);
document.getElementById('next').onclick=()=>move(1);
modal.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}};
modal.onclick=e=>{if(e.target===modal)modal.close()};
</script></html>`;
fs.writeFileSync(f,head+panels+end);
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 try{let p=await b.newPage({viewport:{width:1400,height:950}});let err=[];p.on('pageerror',e=>err.push(e.message));
 await p.goto(require('node:url').pathToFileURL(f).href);await p.evaluate(()=>Promise.all([...document.querySelectorAll('section img')].map(pic=>pic.decode())));
 assert.equal(await p.locator('section button').count(),45);await p.screenshot({path:path.join(base,'closing56/book.jpg'),quality:85,fullPage:true});await p.locator('.main button').first().click();await p.keyboard.press('ArrowRight');assert.match(await p.locator('nav span').innerText(),/되찾은 이름/);await p.keyboard.press('Escape');
 await p.setViewportSize({width:390,height:810});await p.locator('summary').nth(2).click();await p.locator('section button').last().click();assert.match(await p.locator('nav span').innerText(),/의 샘/);await p.locator('#exit').click();assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(err,[]);console.log('PASS review',fs.statSync(f).size)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
