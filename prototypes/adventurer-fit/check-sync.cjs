const data=require('./frames.json'),bind=require('./bind.cjs'),assert=require('node:assert/strict')
for(const [sex,a] of Object.entries(data.actors)){
 for(let m of ['idle','walk']){
  let delta=(q,key)=>q[key].map((x,i)=>Math.round(10*(x-q.head[i]))/10)
  let span=qs=>[0,1].map(i=>{const p=qs.map(q=>delta(q,'grip')[i]);return Math.round((Math.max(...p)-Math.min(...p))*10)/10})
  const frames=a[m].frames,after=frames.map((f,k)=>bind(sex,m,k,f).frame.joints)
  assert.deepEqual(span(after),[0,0])
  for(let q of after)assert.deepEqual(delta(q,'cape'),delta(after[0],'cape'))
  console.log(sex,m,span(frames.map(f=>f.joints)),span(after))
 }
}
