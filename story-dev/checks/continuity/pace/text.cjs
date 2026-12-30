'use strict';
// Node --expose-internals accesses the parser shipped with Node. Use the harvest simulator for generated quest dialogue.
const fs=require('fs'),path=require('path'),acorn=require('internal/deps/acorn/acorn/dist/acorn');
const main=process.env.MAIN_JOURNEY==='1';
const home=path.resolve(__dirname,'../../../dist');
function parse(id){return acorn.parse(fs.readFileSync(path.join(home,id+'.js'),'utf8'),{ecmaVersion:'latest',locations:true})}
function nodes(t,out=[]){
 if(t&&typeof t==='object'){
  if(t.type)out.push(t);
  for(const [key,x] of Object.entries(t))if(key!=='loc')nodes(x,out);
 }
 return out;
}
function val(n){
 if(!n)return null;
 if(n.type==='ArrayExpression')return n.elements.map(val);
 if(n.type==='ObjectExpression')return Object.fromEntries(n.properties.filter(p=>p.key).map(p=>[val(p.key),val(p.value)]));
 if(n.type==='Identifier')return n.name;
 if(n.type==='Literal')return n.value;
 if(n.type==='TemplateLiteral')return n.quasis.map(x=>x.value.cooked).join(' … ');
 if(n.type==='BinaryExpression'&&n.operator==='+')return String(val(n.left)||'')+String(val(n.right)||'');
 if(n.type==='CallExpression'&&n.callee.property?.name==='map')return val(n.callee.object);
 return null;
}
const name=n=>n.callee?.name||n.callee?.property?.name||'';
const decl=(tree,k)=>nodes(tree).find(n=>n.type==='VariableDeclarator'&&n.id.name===k)?.init;
const variable=(tree,k)=>val(decl(tree,k));
const rows=t=>Array.isArray(t)?t.flat(Infinity).filter(x=>typeof x==='string'):t?[t]:[];
const spoken=t=>rows(t).flatMap(x=>x.split('|')).map(x=>x.replace(/^[가-힣][ +*]/,'').trim());
const total=lines=>({chars:lines.reduce((a,line)=>a+[...line].length,0),lines:lines.length});
const literal=n=>n?.type==='Literal'&&typeof n.value==='string'&&/[가-힣]/.test(n.value);
const sayLines=(tree,low,high)=>nodes(tree).filter(n=>literal(n)&&n.loc.start.line>=low&&n.loc.start.line<high&&n.value.length>=9&&/[.?!…]|[요다네어]$/.test(n.value)).map(n=>n.value);
const voices=val(nodes(parse('events/road-voices')).find(n=>n.type==='ObjectExpression'));
const chapter=parse('events/job-chapters');
const [jobs,tales,replies,insights,leads,vows]=['paths','tales','replies','evidence','leads','vows'].map(k=>variable(chapter,k));
const story={roads:{},late:[],warrior:{}};
const functionNode=(tree,id)=>nodes(tree).find(n=>n.type==='FunctionDeclaration'&&n.id?.name===id);
// Travellers signing older pages get a different introduction. Measure
// the normal offer and report for people visiting each local desk.
const variants=decl(functionNode(chapter,'archiveTalk'),'lines');
const archiveScript=variants.test.name==='signing'?variants.alternate:variants;
if(archiveScript.test.name!=='accept')throw Error('local archive dialogue changed');
const conclusion=functionNode(chapter,'conclude');
const notes=val(decl(conclusion,'note')?.object);
const remind=nodes(conclusion).find(n=>name(n)==='push'&&n.arguments?.[0]?.elements?.[1]?.left?.name==='note');
if(!notes?.mage||!remind)throw Error('travel note dialogue changed');
const reminders=job=>[notes[job]+val(remind.arguments[0].elements[1].right),val(remind.arguments[1].elements[1])];
// Model the local offer on arrival with nothing done yet, then all four
// assignments reported together. Include the adventurer's own reply.
function offerText(n,town){
 if(n.type==='Identifier'&&n.name==='town')return town;
 if(n.type==='ConditionalExpression')return offerText(n.alternate,town);
 if(n.type==='MemberExpression'&&n.object.name==='ready')return '4';
 if(n.type==='BinaryExpression'&&n.operator==='+')return offerText(n.left,town)+offerText(n.right,town);
 return val(n);
}
function archiveAt(key){
 const call=nodes(parse('events/'+key)).find(n=>name(n)==='field'&&val(n.arguments[0])===key);
 const town=val(call?.arguments[1])?.places?.[key];
 if(!town)throw Error('unknown survey town '+key);
 const lines=[...archiveScript.consequent.elements,...archiveScript.alternate.elements].map(n=>offerText(n.elements[1],town));
 if(lines.length!==6||lines.some(line=>!line))throw Error('archive route changed');
 return lines;
}
const finalLines=nodes(functionNode(parse('events/finale'),'epilogue')).filter(n=>n.type==='CallExpression'&&name(n)==='dialogue'&&literal(n.arguments[0])).map(n=>val(n.arguments[0]));
const finalOption=[...(process.env.ESCORT==='1'&&!main?['엘 심부름을']:[]),...(!main?['엘 편지가']:[]),'나 내일은'].map(start=>{
 const matches=finalLines.filter(t=>t.startsWith(start));
 if(matches.length!==1)throw Error('Unexpected epilogue '+start);
 return matches[0];
});

for(const [job,keys] of Object.entries(jobs)){
 story.roads[job]=keys.map((k,i)=>{
   const archive=archiveAt(k);
   const lines=[...tales[k].slice(2),...replies[k].slice(0,2),...insights[k][2].split('|'),leads[k],...(main?[]:archive)];
   // First promotion text and camera timing are recorded by the journey itself.
   if(i===keys.length-1)lines.push(...vows[job]);
   else lines.push(...reminders(job));
   const more=Object.values(voices[k]).flat();
   return {id:k,...total([...lines,...more]),extra:total(more),goals:k==='dawnwall'?5:k==='openhand'?4:3,field:total([...tales[k].slice(3,-1),...insights[k][2].split('|')]),archivist:total(archive)};
 });
}
const late=parse('events/last-leaf'),finale=parse('events/finale');
const [q,traces,choices,discoveries,news,end,origins]=['rows','traces','choices','discoveries','news','ending','origins'].map(k=>variable(late,k));
// Dynamic ending variants share authored text. Count the actual report
// and the solved investigation responses on the modern campaign route.
q[5][11]=[variable(late,'yuna'),...(!main?[val(decl(late,'remembered').callee.object)[1]]:[]),variable(late,'promise')].join('|');
const afterPuzzle=variable(late,'afterPuzzle');
discoveries[1]=afterPuzzle[1];discoveries[2]=afterPuzzle[2];
const rescue=variable(parse('events/field-rescue'),'routes'),letters=variable(finale,'letters'),desks=variable(parse('events/field-letters'),'rows');
// Model one qualifying skill hit in each accepted rescue. field-rescue
// adds one line before the thanks, regardless of how many posts were
// opened by skills. No extra input, XP or kill is credited here.
// Set RESCUE_SKILL=0 to measure the ordinary rescue route independently.
const skillReports=!main&&process.env.PACE_LEGACY!=='1'&&process.env.RESCUE_SKILL!=='0';
const rescueVoices=variable(parse('events/rescue-voices'),'voices');
const rescueLine=(c,k)=>{
 const text=rescueVoices?.[c]?.[k];
 if(typeof text!=='string'||!text.trim())throw Error('Missing rescue report '+c+'/'+k);
 return text;
};
const reports=rescue.map((tasks,c)=>skillReports?tasks.map((_,k)=>rescueLine(c,k)):[]);
story.rescueReports=total(reports.flat());
if(story.rescueReports.lines!==(skillReports?12:0))throw Error('Check the rescue route count');
const warnings=variable(finale,'warnings');
const episodes={};
const after=variable(parse('events/afterword'),'stories').map(x=>x[0]);
for(const tag of ['signals','tomorrow','crossing']){
 for(const n of nodes(parse('events/episode-'+tag)))if(n.type==='CallExpression'&&name(n)==='register'){
   const [i,item]=n.arguments.map(val);episodes[i]=item;
 }
}
if(process.env.PEEK)console.error(q?.[0]?.length,choices?.[0]?.length,news?.map(x=>x.length),traces?.map(x=>x.length),rescue?.map(x=>x.length),Object.values(episodes).map(i=>i.goals?.length),Object.keys(episodes),story.roads.mage[0]);
// The sixth clue falls back to a profession-specific memory instead of discoveries[5].
// The modeled route completes all five afterwords and takes the slippers.
const lastReply=variable(functionNode(finale,'memory'),'reply');
const slippers=val(decl(functionNode(finale,'epilogue'),'memory').consequent);
story.lastMemory=Object.fromEntries(Object.keys(origins).map(job=>{
 const last=q[5][10],clue=job==='warrior'?last:last.replace(/그럼 수확제[^|]+/,lastReply[job]);
 const lines=spoken(main?[clue]:[clue,slippers]);
 if(lines.length!==(main?4:8))throw Error('Final discovery or epilogue changed');
 return [job,total(lines)];
}));
story.originChars=Object.fromEntries(Object.entries(origins).map(([job,s])=>[job,s.length]));
for(let i=0;i<6;i++){
 const ep=episodes[i],r=q[i],tasks=rescue[i];
 const rescues=tasks.flatMap((t,k)=>skillReports?[t[3],t[4],reports[i][k],t[5]]:t.slice(3,6));
 const lines=[...spoken([i?news[i-1][0]:origins.mage,r[9],i<5?r[10]:'',r[11],warnings[i],traces[i],discoveries[i],choices[i][3][0],i===5?[...end,...finalOption]:[]].filter(Boolean)),rows(choices[i].slice(0,3)).join(''),...rows([ep.intro,ep.outro]).map(x=>x.replace(/^[@#+*]+/,'')), ...(main?[]:[letters[i][4],desks[i].offer,...desks[i].thanks,...rescues])];
 const af=!main&&after[i-1],lettersBack=af?[...spoken([af.request,af.open,af.thanks]),...(af.puzzle?[[af.title,...af.puzzle.slice(0,3)].join('')]:[])]:[];
 lines.push(...lettersBack);
 story.late.push({id:r[0],afterword:{...total(lettersBack),steps:af?.path?.length||0,puzzle:+!!af?.puzzle},...total(lines),goals:ep.goals.length,posts:tasks.reduce((a,n)=>a+n[6].length,0),cutSec:i===5?14.70:0});
}
const h=parse('events/warrior-harvest'),order=variable(h,'order');
const byId={...require('./harvest.cjs').dialogue};
const feast=variable(parse('events/feast'),'cuts');
byId[10]=spoken(feast.flatMap(n=>(n[2]||'').split('\n').filter(Boolean)));
const albert=parse('events/albert-story'),harbor=parse('maps/harbor');
const palaceStart=functionNode(harbor,'afterSpring').loc.start.line,palaceEnd=functionNode(harbor,'capitalFocus').loc.start.line;
const east=parse('maps/east-road'),roadLines=sayLines(east,decl(east,'words').loc.start.line,functionNode(east,'move').loc.start.line);
const requests=(file,count)=>variable(parse(file),'defs').slice(0,count).flatMap(d=>rows([d.intro??d.offer,d.reportLines??d.thanks]));
const motions=nodes(harbor).filter(n=>n.loc.start.line>=palaceStart&&n.loc.start.line<palaceEnd).map(n=>n.type==='Property'&&n.key.name==='ms'?val(n.value):n.type==='CallExpression'&&name(n)==='actor'?val(n.arguments[0]):0).filter(x=>typeof x==='number');
const filmSec=Object.values(variable(albert,'films')).flat().reduce((sum,x)=>sum+x[0],0);
story.warrior=[
 {id:'칼데온',...total([...sayLines(harbor,palaceStart,palaceEnd),...roadLines,...(main?[]:requests('events/quest-log',3))]),cutSec:motions.reduce((x,y)=>x+y,0)/1000},
 {id:'보리여울',...total([...order.slice(0,12).flatMap(i=>byId[i]),...(main?[]:[...requests('events/harvest-errands',2),...sayLines(albert,functionNode(albert,'speakAt').loc.start.line,functionNode(albert,'draw').loc.start.line),...rows(variable(albert,'clues'))])]),cutSec:feast.reduce((a,n)=>a+n[1],0)/1000+(main?0:filmSec),feastSec:feast.reduce((a,n)=>a+n[1],0)/1000,filmSec,feast:total(byId[10])},
 {id:'잿빛 관문',...total(order.slice(12).flatMap(i=>byId[i])),beacons:Object.keys(variable(h,'beacons')).length,beaconActions: Object.values(variable(h,'beacons')).reduce((s,x)=>s+x.actions.length,0),cutSec:0}
];
story.board=variable(parse('events/wayboard'),'lessons');
module.exports=story;
