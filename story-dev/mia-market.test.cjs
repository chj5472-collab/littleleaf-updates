'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
class Node{
 constructor(tag,cls='',txt=''){this.tag=tag;this.className=cls;this.textContent=txt;this.children=[];this.dataset={};this.style={};this.scrollTop=0;this.classList={add:n=>this.className+=' '+n,remove:()=>{},toggle:()=>{}}}
 get isConnected(){return this===root||!!this.parent?.isConnected}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n)}}
 replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.append(...nodes)}
 contains(n){return this===n||this.children.some(c=>c.contains(n))}
 get all(){return this.children.flatMap(c=>[c,...c.all])}
 querySelector(sel){return this.all.find(c=>c.className.split(' ').includes(sel.slice(1)))||null}
 setAttribute(k,v){this[k]=v} addEventListener(){} focus(){} select(){} showModal(){this.open=true} close(){this.open=false} remove(){this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null}
}
const root=new Node('div');
let target='mia',failSave=false,saves=0;
const p={hp:100,coins:100,potions:4,map:0,story:{id:'other',consumables:{version:1,counts:{small_hp_potion:4,small_mp_potion:3},until:{},visited:{}}}};
const c={p,activeCharacterSlot:0,started:true,MAPS:[{storyId:'village'}],Story:{shopAt:()=>({target})},save:()=>{saves++;return !failSave},hud:()=>{},document:{createElement:t=>new Node(t),querySelectorAll:()=>[]},DEFAULT_BINDINGS:{},bindings:{},ACTION_NAMES:{},ACTIONS:{},controlArt:()=>{},validKey:()=>true,$:()=>new Node('div'),setInterval:()=>{}};
c.window=c;vm.createContext(c);
for(const file of ['events/consumables.js','gear/buyback.js','gear/supplies.js','gear/market.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'dist',file),'utf8'),c,{filename:file});
const visit={player:p,slot:0,bagTab:'장비'},current=()=>target==='mia';
const el=(tag,cls,txt)=>new Node(tag,cls,txt),btn=(txt,fn,cls='')=>{const n=el('button',cls,txt);n.onclick=fn;return n};
function draw(){
 root.replaceChildren();
 const supply=c.LeafSupplyUI.market(visit,'mia',current);
 c.LeafMarket({root,visit,shop:'mia',host:supply.host,supply,el,btn,ids:[],items:[],info:{attach(){},hide(){}},read:()=>({bag:[],coins:p.coins}),capacity:50,pressed(){},current,redraw:draw});
}
function click(label){const n=root.all.find(n=>n.tag==='button'&&n.textContent===label);assert.ok(n,label);n.onclick({detail:1})}
function cell(label){const n=root.all.find(n=>n['aria-label']===label);assert.ok(n,label);return n}
function qty(n){const input=root.querySelector('.lm-count');assert.ok(input);input.value=String(n);input.oninput()}
draw();
assert.ok(root.querySelector('.lm-market'));
assert.equal(root.querySelector('.lm-grid').children.length,50);
cell('작은 체력 물약 · 5 코인').onclick({detail:1});qty(3);click('구매하기');
assert.equal(p.coins,85);assert.equal(p.story.consumables.counts.small_hp_potion,7);
click('판매');cell('작은 체력 물약 7개').ondblclick();qty(2);click('담기');
cell('작은 마나 물약 3개').ondblclick();qty(2);click('담기');
assert.equal(p.coins,85);assert.equal(p.story.consumables.counts.small_hp_potion,7);
const sale=root.all.find(n=>n.className.includes('lm-checkout'));sale.onclick();
assert.equal(p.coins,89);assert.equal(p.story.consumables.counts.small_hp_potion,5);assert.equal(p.story.consumables.counts.small_mp_potion,1);
click('재구매');click('작은 체력 물약 × 2');assert.equal(p.coins,86);assert.equal(p.story.consumables.counts.small_hp_potion,7);
const api=c.LeafConsumables,entry={kind:'supply',itemId:'small_hp_potion',count:7,quoted:1,quantity:1};
assert.equal(api.sellBasket([entry,entry],0,'sunleaf').ok,false);assert.equal(p.coins,86);
failSave=true;assert.equal(api.buy('small_hp_potion',1,0).ok,false);assert.equal(p.coins,86);assert.equal(p.story.consumables.counts.small_hp_potion,7);assert.equal(api.sellBasket([entry],0,'sunleaf').ok,false);assert.equal(p.story.consumables.counts.small_hp_potion,7);assert.equal(p.coins,86);
failSave=false;target='duncan';assert.equal(api.sellBasket([entry],0,'sunleaf').ok,false);
target='mia';p.story.id='heal';p.story.status='active';p.story.count=0;
assert.equal(api.sellBasket([{kind:'supply',itemId:'mixed_potion',count:4,quoted:2,quantity:4}],0,'sunleaf').ok,false);
c.LeafBuyback.clear(p);draw();assert.ok(!root.all.some(n=>n.textContent==='작은 마나 물약 × 2'));
const live=fs.readFileSync(path.join(__dirname,'dist/gear/live.js'),'utf8');
assert.match(live,/LeafSupplyUI\.market\(visit,at\.target,current\)/);assert.doesNotMatch(live,/LeafSupplyUI\.shop\(body/);
console.log('Mia common market: purchase, sale cart, buyback, invalid/duplicate checks and rollback passed');
