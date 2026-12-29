'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/dist/events/fighter-puzzle.js','utf8'),catalog=new Map();
vm.runInNewContext(source,{window:{LeafRoadCases:{register(id,scene){assert(!catalog.has(id));catalog.set(id,scene)}}}});
const copy=x=>JSON.parse(JSON.stringify(x));
const e={key:'SPACE',time:2.1,elapsed:.2,job:'fighter',prev:null,errors:0,advised:true};
const arrows={'→':'right','←':'left','↑':'up','↓':'down'};
function keyFor(p,s){
 const line=p.hint(s,e);assert(line&&line.length<95&& !line.includes('undefined'),line);
 const match=line.match(/[↑↓←→]|SPACE/);assert(match,line);
 return arrows[match[0]]||'use';
}
function point(id,s,key){
 const dx=key==='left'?-1:key==='right'?1:0,dy=key==='up'?-1:key==='down'?1:0;
 if(id==='emberstep')return key==='use'?[820,337]:[109+(s.at%7+dx)*83,86+(Math.floor(s.at/7)+dy)*57];
 if(id==='tidebreak')return key==='use'?[482,342]:[116+(s.at%8+dx)*103,120+(Math.floor(s.at/8)+dy)*80];
 if(id==='cinderpit'){
  const n=s.dir.length;return key==='use'?[480,339]:[480+(s.at+dx-(n-1)/2)*(n===5?165:194),188+dy*46];
 }
 if(s.step===3)return [183+198*['left','up','right','use'].indexOf(key),339];
 return key==='use'?[480,339]:[560+dx*225,125+(s.at+dy)*70];
}
const frame=(p,s,prev)=>{
 const g={fillRect(...a){assert(a.every(Number.isFinite));assert(a[2]>0&&a[3]>0)}};
 const state=JSON.stringify(s);
 p.draw(g,s,{...e,prev,elapsed:.068,actor(x,y,d,walk,scale){assert([x,y,d,walk,scale].every(Number.isFinite))},label(text,x,y,c,size){
  assert(Number.isFinite(x)&&Number.isFinite(y));assert(0<=x&&x<=960&&0<=y&&y<=376);assert(typeof c==='string'&&size>=15);assert(!String(text).includes('undefined'))
 }});
 assert.equal(JSON.stringify(s),state);
};
test('전직 지역의 네 퍼즐 등록',()=>assert.deepEqual([...catalog.keys()],['emberstep','tidebreak','cinderpit','openhand']));
for(const [id,p] of catalog)test(id+' · 힌트만으로 끝까지, 터치와 키보드, 오답, 이어하기, 그림 갱신',()=>{
 assert.equal(typeof p.start,'string');
 let s=copy(p.initial(e)),turns=0,solved=false;
 const visited=new Set(),rounds=new Set(),mistakes=new Set(),taps=[];
 while(turns<110&&!solved){
  const signature=JSON.stringify(s);assert(!visited.has(signature),'loop '+id+' '+signature);visited.add(signature);
  assert(Number.isInteger(s.step)&&s.step>=0&&s.step<p.goals.length&&signature.length<8000);
  assert(p.help(s,e).length>8);assert.equal(JSON.stringify(s),signature);
  const k=keyFor(p,s);assert.equal(JSON.stringify(s),signature,'immutable hint');
  if(!rounds.has(s.step)){
   rounds.add(s.step);
   const wrong=id==='tidebreak'?'left':id==='openhand'&&s.step===3?(k==='left'?'right':'left'):'use';
   const fail=p.act(s,wrong,e);assert.equal(fail.fx,'bad');assert.equal(JSON.stringify(s),signature,'bad action moved player');
   mistakes.add(s.step);
  }
  const [x,y]=point(id,s,k);assert(x>=0&&x<960&&y>=0&&y<376);
  assert.equal(p.click(s,x,y,e),k,id+' '+signature+' '+k);
  const before=copy(s),result=p.act(s,k,e);assert(result&&!['bad'].includes(result.fx),JSON.stringify(result));
  frame(p,s,before);s=copy(s);turns++;taps.push(k);solved=!!result.won;
 }
 assert.equal(solved,true,id+' solved');assert.equal(rounds.size,p.goals.length);assert.equal(rounds.size,mistakes.size);
 assert.equal(s.step,p.goals.length-1);assert(s.done);
 const replay=copy(p.initial(e));
 for(const k of taps){const command=p.click(replay,...point(id,replay,k),e);p.act(replay,command,e)}
 assert.deepEqual(copy(replay),s);
 console.log(id+' · '+turns+' actions  '+taps.map(t=>({up:'↑',down:'↓',left:'←',right:'→',use:'●'})[t]).join(''));
});
test('옹기 모서리 밀기 방지와 안전한 옆길, 북장단 합주 오답 복구',()=>{
 const f=catalog.get('emberstep'),a=f.stage(0);a.at=9;assert.equal(f.act(a,'down',e).fx,'move');
 const before=JSON.stringify(a),r=f.act(a,'down',e);
 assert.equal(r.fx,'bad');assert.equal(JSON.stringify(a),before);
 const tide=catalog.get('tidebreak'),b=tide.stage(0);
 assert.notEqual(tide.act(b,'use',e).fx,'bad');assert.equal(b.beat,1);assert.equal(b.at,8);assert(keyFor(tide,b));
 const drum=catalog.get('openhand'),d=drum.stage(2);d.offset=[0,0,0];
 assert.equal(drum.act(d,'use',e).fx,'good');assert.equal(d.step,3);
 for(let i=0;i<3;i++)drum.act(d,keyFor(drum,d),e);
 assert.equal(keyFor(drum,d),'use');assert.equal(drum.act(d,'up',e).fx,'bad');assert.equal(d.beat,3);
 drum.act(d,'use',e);assert.equal(d.beat,4);
});
