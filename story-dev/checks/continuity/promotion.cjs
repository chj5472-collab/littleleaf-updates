'use strict';
// The same card must be selected before the voyage and after the slot reopens.
const {promotions}=require('../../second-play.cjs');
const defaults={warrior:'DarkKnight',mage:'Druid',archer:'ShadowArcher',fighter:'Qi'};
module.exports=function promotion(job,card=process.env.LEAF_CARD||defaults[job]){
 if(!Object.hasOwn(promotions,job)||!Object.hasOwn(promotions[job],card))throw Error('Unexpected card '+job+' / '+card);
 return [card,promotions[job][card]];
};
