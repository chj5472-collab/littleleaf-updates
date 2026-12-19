'use strict';
window.LeafExpeditions=(()=>{
 const budgets={
  15:{xp:[1250,1370,1490,1610,1730],kills:30,mob:25,boss:150},
  20:{xp:[1850,1990,2130,2270,2410],kills:38,mob:30,boss:180},
  25:{xp:[2550,2710,2870,3035,3200],kills:48,mob:35,boss:210}
 };
 return Object.freeze({killXP(level,isBoss){
  const budget=budgets[level];
  return budget?(isBoss?budget.boss:budget.mob):0;
 }});
})();
