'use strict';
// Call immediately before initJobState(). That function materializes all skill
// IDs, including rank 0, so the saved rank map is also our one-time marker.
window.LeafVolleyBindings=(()=>{
 function restore(p,defaults){
  const id=p?.job==='mage'?'lightningChain':p?.job==='archer'?'fanShot':p?.job==='fighter'?'thunderStomp':null;
  if(!id||!p.secondJob||p.level<30||Object.hasOwn(p.jobSkills??{},id))return false;
  const base=JOBS[p.job].skills.filter(key=>JOB_SKILLS[key]?.type==='active');
  const first=base.indexOf(id)+1;
  if(!first)return false;
  // Only shift jobN. Reading all of DEFAULT_BINDINGS would invoke the potion
  // and jump getters while the rest of this character is still loading.
  const last=Object.keys(defaults).reduce((n,key)=>
   /^job[1-9]\d*$/.test(key)?Math.max(n,Number(key.slice(3))):n,0);
  if(last<=first)return false;
  const old=p.bindings??{},keys={...old};
  for(let n=last-1;n>=first;n--){
   const src='job'+n;
   // The original binding loader ignores the old DigitN placeholders.
   // Resolve them before moving jobN or they claim a numbered quick slot.
   const placeholder=p.bindingVersion!==3&&p.bindingVersion!==4&&n<=8&&old[src]==='Digit'+n;
   keys['job'+(n+1)]=!placeholder&&Object.hasOwn(old,src)?old[src]:defaults[src]??null;
  }
  keys['job'+first]=null;
  p.bindings=keys;
  // Very old shared bars are copied by restoreCharacterQuickbar after this
  // hook. Import their slots here so both layouts migrate, without modifying
  // the global copy used by other characters.
  const shared=!p.quickbarVersion&&(!p.desktopQuickbar||!p.mobileQuickbar)&&
   typeof legacyQuickbar==='function'?legacyQuickbar():null;
  for(const key of ['desktopQuickbar','mobileQuickbar']){
   const bar=p[key]??shared;
   if(!Array.isArray(bar?.slots))continue;
   const slots=bar.slots.map(control=>{
    if(typeof control!=='string'||!/^job[1-9]\d*$/.test(control))return control;
    const n=Number(control.slice(3));
    return n>=first&&n<last?'job'+(n+1):control;
   });
   p[key]={...bar,slots};
  }
  p.jobSkills={...p.jobSkills,[id]:0};
  return true;
 }
 return Object.freeze({restore});
})();
