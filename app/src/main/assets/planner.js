'use strict';
// Uniform integer in [0,n), with rejection of the short final interval.
function pickIndex(n){
 const api=window.crypto;
 if(!api||!api.getRandomValues)return Math.floor(Math.random()*n);
 const data=new Uint32Array(1), cap=Math.floor(4294967296/n)*n;
 do{api.getRandomValues(data);}while(data[0]>=cap);
 return data[0]%n;
}
function shuffled(items){
 const deck=items.slice();
 for(let i=deck.length-1;i>0;i--){
   const j=pickIndex(i+1);
   [deck[i],deck[j]]=[deck[j],deck[i]];
 }
 return deck;
}
const picker={mode:'',method:'',text:'',pool:[],deck:[],item:null,rolling:false,loop:0,selected:[],recent:[]};
function candidates(rows,mode,method,text,likes){
 const parts=text.split(/[，、,\s]+/).filter(Boolean).map(normalize);
 return rows.filter(d=>(!method||method===d.method) &&
   (mode!=='quick'||(d.steps.length<=10&&d.steps.reduce((a,s)=>a+(s.seconds||0),0)<=1200))&&
   (mode!=='fav'||likes.includes(d.id))&&
   parts.every(t=>d.sItems.includes(t)||d.sTitle.includes(t)));
}
function freshDeck(pool,blocked){
 // The deck is popped from the end. Recent dishes stay eligible late in the round.
 return shuffled(pool.filter(d=>blocked.includes(d.id))).concat(
   shuffled(pool.filter(d=>!blocked.includes(d.id))));
}
function nextPreview(){
 const p=picker;
 if(!p.deck.length){
   if(p.selected.length>=p.pool.length)p.selected=[];
   const available=p.pool.filter(d=>!p.selected.includes(d.id));
   const recent=p.recent.slice(0,Math.min(12,Math.max(0,available.length-1),Math.ceil(available.length/4)));
   p.deck=freshDeck(available,recent);
   if(p.deck.length>1&&p.item===p.deck[p.deck.length-1])p.deck.unshift(p.deck.pop());
 }
 p.item=p.deck.pop();
 const next=p.deck[p.deck.length-1];
 // Decode one atlas ahead instead of holding the full catalogue in memory.
 if(next&&window.Image){
   p.preload=new window.Image();
   p.preload.src=next.large>=0?'detail'+Math.floor(next.large/9)+'.webp':next.feature>=0?'food.webp':'d'+Math.floor(next.photo/49)+'.webp';
 }
}
function stopLoop(){
 if(picker.loop)clearTimeout(picker.loop);
 picker.loop=0;
}
function deal(){
 stopLoop();
 if(page!=='lucky'||!picker.rolling||document.hidden||overlay.innerHTML)return;
 picker.loop=setTimeout(()=>{
   if(page!=='lucky'||!picker.rolling)return;
   nextPreview();
   const card=$('dishSlot');
   if(card)card.innerHTML=luckyCard();
   deal();
 },reduced()?1500:670);
}
function startPicker(reset){
 const p=picker;
 stopLoop();
 if(reset){
   p.pool=candidates(all,p.mode,p.method,p.text,favorites);
   p.deck=[];p.selected=[];p.item=null;
 }
 p.rolling=p.pool.length>1;
 if(p.pool.length)nextPreview();
 if(page!=='lucky')goto('lucky',false);else draw();
}
function settle(){
 const p=picker;
 if(!p.item||!p.rolling||page!=='lucky')return;
 stopLoop();p.rolling=false;
 p.selected.push(p.item.id);
 p.recent=[p.item.id].concat(p.recent.filter(id=>id!==p.item.id)).slice(0,12);
 save('recent',p.recent);
 feedback();refresh();
}
// Keep small atlas tiles at native resolution even on high-density phones.
function tableSetting(d){
 const density=window.devicePixelRatio||1;
 const pixels=d.large>=0||d.feature>=0?405:164;
 const size=Math.min(160,Math.floor(pixels/density));
 const side=Math.min(44,Math.floor(134/density));
 const sides=Array.from(new Set(d.pics)).slice(0,2).map(id=>ingredientPic(d,d.pics.indexOf(id),'sidepic')).join('');
 return '<div class="place-setting '+(size<=86?'small-plate':'')+'" style="--dish:'+size+'px;--side:'+side+'px" aria-hidden="true">'+
   '<div class="sides">'+sides+'</div><div class="plate">'+imageBox(d,'rollpic')+'</div><i class="sticks"></i></div>';
}
function luckyCard(){
 const d=picker.item;
 if(!d)return '';
 const inner=tableSetting(d)+'<div class="rollInfo"><strong>'+safe(d.name)+'</strong><small>'+labels[d.method]+' · '+d.ingredients.length+' 项备料 · '+d.steps.length+' 步</small></div>';
 return picker.rolling?'<div class="ticket moving">'+inner+'</div>':btn('dish',inner,'ticket stopped',d.id);
}
function lucky(){
 const p=picker;
 return '<div class="picktitle"><h1>今天吃什么</h1>'+btn('limits',icon('list',18)+'筛选','shuffle'+(p.method||p.text?' filtered':''))+'</div>'+
 '<div class="pickmodes">'+[['','全部'],['quick','制作简单'],['fav','我的收藏']].map(x=>chip('mode',x[1],x[0],x[0]===p.mode)).join('')+'</div>'+
 (!p.item?empty(p.mode==='fav'?'没有符合条件的收藏':'换个食材试试')+btn('clearLimits','看看全部','secondary'):
 '<div class="deck '+(p.rolling?'':'landed')+'"><div id="dishSlot">'+luckyCard()+'</div></div>'+
 '<div class="pickactions">'+(p.rolling?btn('settle','<i></i>停！','primary stop'):
 (p.pool.length>1?btn('again',icon('shuffle',19)+'再抽一次','secondary'):'')+btn('dish','就吃这个'+icon('arrow',19),'primary',p.item.id))+'</div>');
}
let filterMethod='';
function limits(){
 filterMethod=picker.method;
 modal('<h2>挑个范围</h2><div id="methodGrid">'+methodGrid()+'</div><div class="searchbar">'+icon('search',18)+'<input type="text" id="contains" aria-label="想吃的食材" placeholder="食材，如鸡蛋、番茄" maxlength="40" value="'+safe(picker.text)+'"></div>'+
 '<div class="limitbar">'+btn('clearLimits','重置','plain')+btn('applyLimits','开始抽','primary')+'</div>');
}
function methodGrid(){
 return [''].concat(Object.keys(labels).filter(k=>k!=='全部')).map(k=>chip('pickMethod',k?labels[k]:'全部',k,k===filterMethod)).join('');
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopLoop();else deal();});
