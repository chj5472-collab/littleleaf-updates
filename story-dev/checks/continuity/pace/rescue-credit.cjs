'use strict';
// The pacing model assumes a completed rescue. Take the same callback that
// the expedition hands to its rescue dialogue, without patching game source.
const assert=require('node:assert/strict');
module.exports=function rescueCredit(g,points){
 const arc=g.p.story.journal.finale,{chapter,stage}=g.MAPS[g.p.map].finale;
 const book=arc.books[chapter];
 assert.equal(arc.chapter,chapter);
 assert.equal(book.step,stage);
 assert.equal(points,stage===1?20:30);
 assert(!g.LeafFieldRescue);
 let settled=false;
 g.LeafFieldRescue={talk(_play,credit){
  assert(!settled);
  credit(arc,chapter,book,stage,points);settled=true;
  return true;
 }};
 try{assert(g.LeafFinale.talk());assert(settled,'Rescue report did not reach the expedition')}
 finally{delete g.LeafFieldRescue}
};
