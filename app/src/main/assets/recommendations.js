'use strict';
// All inputs stay on this device. Browsing is distinct from finishing or drawing a dish.
let viewed=[], covers=[], shownDay, rotation;
const frequency=new Map();
function localDay(){
 const d=new Date(Date.now());
 // Express the local calendar date as an integer, including on 23/25 hour days.
 return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
}
function initSuggestions(ids){
 viewed=ids.slice(0,24);
 covers=all.filter(d=>d.feature>=0||d.large>=0);
 rotation=read('rotation',null);
 if(!rotation||!Number.isInteger(rotation.offset)){
   rotation={offset:pickIndex(covers.length)};
   save('rotation',rotation);
 }
 frequency.clear();
 for(const d of all){
   for(const id of new Set(d.pics))frequency.set(id,(frequency.get(id)||0)+1);
 }
}
function todayPick(){
 shownDay=localDay();
 return covers[(shownDay+rotation.offset)%covers.length];
}
function swapPick(){
 rotation.offset=(rotation.offset+1)%covers.length;
 save('rotation',rotation);
}
function recordView(d){
 const id=d.merge||d.id;
 viewed=[id,...viewed.filter(v=>v!==id)].slice(0,24);
 save('views',viewed);
}
function homeCards(pick){
 const methods=new Map(), items=new Map();
 // Recent visits carry more weight. Ignore staples such as salt, oil and water.
 viewed.forEach((id,index)=>{
   const d=byId[id], weight=Math.pow(.72,index);
   methods.set(d.method,(methods.get(d.method)||0)+weight);
   for(const pic of new Set(d.pics)){
     if(frequency.get(pic)<=70)items.set(pic,(items.get(pic)||0)+weight);
   }
 });
 // Stable within the same visit, including when a favourite toggles.
 let seed=(shownDay+1)*1009+rotation.offset;
 for(const ch of viewed.join('|'))seed=Math.imul(seed^ch.charCodeAt(0),16777619);
 const ranked=[];
 for(const d of all){
   if(d===pick||viewed.includes(d.id))continue;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   let shared=0;
   for(const pic of new Set(d.pics))shared+=items.get(pic)||0;
   const score=(methods.get(d.method)||0)+Math.min(shared,2.5)+seed/4294967296;
   ranked.push({d,score});
 }
 ranked.sort((a,b)=>b.score-a.score);
 const cards=[], counts=new Map();
 for(const {d} of ranked){
   const count=counts.get(d.method)||0;
   if(count===2)continue;
   cards.push(d);
   counts.set(d.method,count+1);
   if(cards.length===8)break;
 }
 return cards;
}
