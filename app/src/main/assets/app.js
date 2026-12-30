'use strict';
const app=document.getElementById('app'), overlay=document.getElementById('overlay');
const native=window.Kitchen;
const version=native?native.version():'1.2.1';
const read=(k,v)=>{try{return JSON.parse(localStorage.getItem('ff.'+k))||v;}catch(e){return v;}};
function save(k,v){try{localStorage.setItem('ff.'+k,JSON.stringify(v));}catch(e){notice('本机没有可用存储空间，进度未保存');}}
let all=[], byId={}, page='home', dish, from=[], query='', method='', source='', maxRows=30;
let favorites=read('likes',[]), basket=read('basket',[]), checked=read('checked',{}), historyIds=read('history',[]);
let session=read('session',null), toastTask;
const $=id=>document.getElementById(id);
const isFav=d=>favorites.includes(d.merge||d.id);
const btn=(a,txt,cls='',arg='',label='')=>'<button type="button" class="'+cls+'" data-action="'+a+'" data-arg="'+safe(arg)+'"'+(label?' aria-label="'+safe(label)+'"':'')+'>'+txt+'</button>';
const back=()=>btn('back',icon('back'),'round','','返回');
const head=(title,side='')=>'<header class="head">'+back()+'<h2>'+safe(title)+'</h2>'+(side||'<i></i>')+'</header>';
function notice(t){
 clearTimeout(toastTask); $('toast').textContent=t; $('toast').classList.add('visible');
 toastTask=setTimeout(()=>$('toast').classList.remove('visible'),2400);
}
function openUrl(u) { if(native) native.visit(u); else window.open(u,'_blank','noopener,noreferrer'); }
function goto(target,remember=true){
 if(remember)from.push({page,dish,top:window.scrollY,method,query,source,maxRows});
 else from=[];
 page=target; draw();
}
function openDish(d){
 recordView(d);
 from.push({page,dish,top:window.scrollY,method,query,source,maxRows});
 dish=d;page='detail';draw();
}
function modal(content){
 stopLoop();
 overlay.innerHTML='<div class="shade" data-action="dismiss"></div><section class="sheet" role="dialog" aria-modal="true">'+
 btn('dismiss',icon('close'),'round x','','关闭')+content+'</section>';
 document.body.classList.add('fixed');
}
function dismiss(){overlay.innerHTML='';document.body.classList.remove('fixed');if(page==='lucky')deal();}
function confirmAction(title,description,label,action,arg=''){
 modal('<h2>'+safe(title)+'</h2><p>'+safe(description)+'</p>'+btn(action,label,'primary',arg)+btn('dismiss','取消','plain wide'));
}
window.appBack=()=>{
 if(overlay.innerHTML){dismiss();return true;}
 if(page==='cook'){dish=byId[dish.merge||dish.id];page='detail';draw();return true;}
 if(from.length){
   const last=from.pop(); ({page,dish,query,method,source,maxRows}=last);draw(last.top);return true;
 }
 if(page!=='home'){goto('home',false);return true;}
 return false;
};
function tabs(){
 return '<nav>'+[['home','recipes','菜谱'],['lucky','shuffle','今天吃什么'],['list','cart','清单'],['mine','person','我的']].map(t=>
 btn('tab',icon(t[1],24)+'<span>'+t[2]+'</span>'+(t[0]==='list'&&basket.length?'<b></b>':''),page===t[0]?'active':'',t[0])).join('')+'</nav>';
}
function tile(index,sheet,cls,n=7){
 const pos=(v)=>(v*100/(n-1)).toFixed(4)+'%';
 return '<div class="photo '+cls+'" aria-hidden="true" style="--sheet:url('+sheet+'.webp);--grid:'+(100*n)+'%;--x:'+pos(index%n)+';--y:'+pos(Math.floor(index/n))+'"></div>';
}
function imageBox(d,cls=''){
 if(d.large>=0)return tile(d.large%9,'detail'+Math.floor(d.large/9),cls,3);
 if(d.feature>=0)return tile(d.feature,'food',cls,3);
 return tile(d.photo%49,'d'+Math.floor(d.photo/49),cls);
}
function ingredientPic(d,i,cls='mini'){
 const id=d.pics&&d.pics[i];
 return id>=0?tile(id%49,'i'+Math.floor(id/49),cls):'';
}
function feedback(){
 if(native&&native.stepFeedback)native.stepFeedback();
}
function heart(d,cls='') {
 return btn('fav',icon('heart',21,isFav(d)),'round like '+cls+(isFav(d)?' liked':''),d.merge||d.id,isFav(d)?'取消收藏':'收藏');
}
function subtitle(d){return safe(labels[d.method])+'<em>·</em>'+d.steps.length+' 步<em>·</em>'+sources[d.source];}
function row(d) {
 return '<div class="row">'+btn('dish',imageBox(d,'thumb')+'<span><strong>'+safe(d.name)+'</strong><small>'+subtitle(d)+'</small></span>','row-main',d.id)+heart(d)+'</div>';
}
function rows(list,none='暂时没有菜谱'){
 return list.length?list.map(row).join(''):empty(none);
}
function empty(msg){return '<div class="empty">'+logo+'<p>'+safe(msg)+'</p></div>';}
function section(title,action,text,arg=''){
 return '<div class="section"><h2>'+title+'</h2>'+btn(action,text+icon('right',16),'plain',arg)+'</div>';
}
function resume(){
 if(!session) return '';
 const d=byId[session.id];
 return btn('resume',icon('play',17,true)+'<span>继续做 · '+safe(d.name)+'</span><small>第 '+(session.i+1)+' 步</small>'+icon('right',16),'resume');
}
function home(){
 const pick=todayPick(), cards=homeCards(pick);
 return '<div class="brand"><h1>'+logo+'饭饭</h1></div>'+
 btn('search',icon('search')+'搜菜名、食材或做法','searchbar')+resume()+
 '<div class="hero">'+btn('dish',imageBox(pick,'full')+'<span class="shade-photo"></span><span class="feature">'+icon('star',16,true)+'今日推荐</span><div class="covertext"><strong>'+safe(pick.name)+'</strong><span>'+labels[pick.method]+'<em>·</em>'+pick.ingredients.length+' 项备料<em>·</em>'+pick.steps.length+' 步</span></div>','hero-open',pick.id)+
 btn('hero',icon('restart',16)+'换一道','swap')+heart(pick,'onphoto')+'</div>'+
 btn('catalog','<h2>按做法找菜</h2><span>全部做法'+icon('right',16)+'</span>','section browse-methods')+
 '<div class="methods">'+['炒','煮','炖','蒸','煎','炸','拌','全部'].map(k=>btn(k==='全部'?'catalog':'method',illustration(k)+'<span>'+labels[k]+'</span>','method',k==='全部'?'':k)).join('')+'</div>'+
 section('家常好菜','method','全部菜谱')+
 '<div class="cards">'+cards.map(d=>'<div class="card">'+btn('dish',imageBox(d,'cardpic')+'<strong>'+safe(d.name)+'</strong><small>'+labels[d.method]+'<em>·</em>'+d.steps.length+' 步</small>','cardbtn',d.id)+heart(d,'onphoto')+'</div>').join('')+'</div>';
}
function catalog(){
 const options=Object.keys(labels).filter(k=>k!=='全部').map(k=>{
   const count=all.filter(d=>d.method===k).length;
   return btn('method',illustration(k)+'<strong>'+labels[k]+'</strong><small>'+count+' 道</small>','cat',k);
 });
 modal('<h2>按做法找菜</h2><div class="method-grid">'+options.join('')+'</div>'+
   btn('method','全部菜谱'+icon('right',18),'secondary all-dishes'));
}
function chip(a,t,v,active){return btn(a,safe(t),'chip'+(active?' active':''),v);}
function results(){
 const list=search(all,query,method,source);
 return '<div class="section"><h2>'+safe(method?labels[method]:'全部菜谱')+' <small>'+list.length+' 道</small></h2>'+
 btn('source',(source?sources[source]:'全部来源')+icon('down',16),'plain')+'</div>'+
 rows(list.slice(0,maxRows),'没找到合适的菜，试试换个食材或清除筛选。')+
 (list.length>maxRows?btn('more','加载更多','secondary'):'')+
 (!list.length?btn('clearAll','清除筛选','secondary'):'');
}
function searchPage(){
 return '<div class="search-head">'+back()+'<div class="searchbar">'+icon('search')+'<input type="search" id="query" autocomplete="off" aria-label="搜索菜谱" value="'+safe(query)+'" placeholder="搜菜名、食材或做法"></div></div>'+
 '<div class="chips">'+chip('filter','全部','',!method)+Object.keys(labels).filter(k=>k!=='全部').map(k=>chip('filter',labels[k],k,method===k)).join('')+'</div>'+
 '<div id="results">'+results()+'</div>';
}
function ingredientList(d) {
 return '<div class="ingredients">'+d.ingredients.map((x,i)=>{
   const key=d.id+':'+i, done=!!checked[key];
   return '<div class="ingredient">'+btn('tick','<i>'+(done?icon('check',15):'')+'</i>'+ingredientPic(d,i)+'<span>'+safe(x)+'</span>',done?'ticked':'',key)+btn('pick',icon('bulb',19),'hint',key,'挑选建议')+'</div>';
 }).join('')+'</div>';
}
function attribution(d){return d.source==='ff'?'<small>饭饭原创 · 家庭版</small>':btn('original',sources[d.source]+' · 查看原文 '+icon('link',16),'plain',original(d.source,d.path));}
function detail(){
 const d=dish, started=session&&(byId[session.id].merge||session.id)===d.id, cart=basket.includes(d.id);
 const large=d.large>=0||d.feature>=0;
 const density=window.devicePixelRatio||1, width=window.innerWidth||375;
 const wide=large&&(Math.min(680,width)-40)*density<585;
 const title='<h1 class="dish-name">'+safe(d.name)+'</h1><small class="meta">'+subtitle(d)+'</small>';
 // 176px originals get a compact portrait, never a full-width stretch.
 const size=Math.max(74,Math.min(large?174:132,Math.floor((large?410:171)/density),Math.round(width*(large ? .42 : .34))));
 const cover=wide?imageBox(d,'banner')+title:
   '<div class="dish-summary" style="--portrait:'+size+'px">'+imageBox(d,'portrait')+'<div>'+title+'</div></div>';
 return head('菜谱详情',heart(d))+cover+
 (d.warning?'<p class="warning">'+safe(d.warning)+'</p>':'')+
 (d.intro?'<p>'+safe(d.intro)+'</p>':'')+(d.notes?'<details '+(d.source==='hoc'?'open':'')+'><summary>制作前须知</summary><p>'+safe(d.notes)+'</p></details>':'')+
 section('备料清单','basket',cart?'已加入清单':'＋ 加入清单',d.id)+ingredientList(d)+
 '<div class="detail-source">'+attribution(d)+'</div>'+
 '<div class="bar pair">'+btn('start',started?'继续做':'从选购开始','primary green',started?'resume':'buy')+
 btn('start',started?'重新开始':'直接烹饪','primary',started?'restart':'prep')+'</div>';
}
function shopping(){
 return '<h1>采购清单</h1>'+(!basket.length?empty('把想做的菜加入清单，买菜时就能逐项勾选。')+btn('tab','去选一道菜','secondary','home'):
 basket.map(id=>{const d=byId[id];return '<div class="shop-block">'+section(safe(d.name),'remove','移除',id)+ingredientList(d)+btn('dish','查看做法 '+icon('right',16),'plain wide',id)+'</div>';}).join(''));
}
function mine(){
 return '<h1>我的厨房</h1>'+resume()+'<div class="numbers">'+btn('likes','<b>'+favorites.length+'</b>收藏菜谱')+btn('history','<b>'+historyIds.length+'</b>做过的菜')+'</div>'+
 [['likes','heart','我的收藏'],['history','clock','烹饪记录'],['update','download','检查更新'],['about','bulb','关于饭饭']].map(t=>btn(t[0],icon(t[1],21)+'<strong>'+t[2]+'</strong>'+(t[0]==='update'?'<small>v'+safe(version)+'</small>':'')+icon('right',17),'setting')).join('')+
 '<div class="signature">'+logo+'饭饭 · v'+safe(version)+'</div>';
}
function about(){return head('关于饭饭')+'<article>'+logo+'<h1>饭饭 v'+safe(version)+'</h1><p>收录 '+all.length+' 道可跟做菜谱、'+skills.length+' 种随步提示。</p><p>菜谱来自 HowToCook（Unlicense）、饭饭原创，以及参考 CookLikeHOC 公开用料与工艺数据独立编写的家庭做法。非品牌官方产品，配图为 AI 示意。</p><p>计时是参考值，食材大小、灶具及海拔会影响熟度。肉、蛋和水产充分加热，留意过敏原，使用明火时请勿离开。后台系统省电可能延迟提醒。</p><p>菜谱和个人记录保存在本机。仅在检查更新或打开外部链接时访问 GitHub。</p>'+btn('original','GitHub · Cuoyobe/fanfan '+icon('link',16),'plain','https://github.com/Cuoyobe/fanfan/')+'</article>';}
function resetTimer(){
 if(native) native.stopTimer();
 if(session) session.timer=null;
}
function begin(kind){
 if(kind==='resume' && session){dish=byId[session.id];page='cook';draw();return;}
 if(kind==='restart'){
   modal('<h2>重新开始</h2><p>原进度和计时将被替换。</p><div class="pair pickactions">'+
     btn('start','从选购开始','primary green','yes-buy')+btn('start','直接烹饪','primary','yes-prep')+'</div>');
   return;
 }
 if(session && !kind.startsWith('yes-')){
   confirmAction('重新开始做菜？','会替换「'+byId[session.id].name+'」的进度并停止原有计时。','确定开始','start','yes-'+kind);
   return;
 }
 dismiss();resetTimer();
 session={id:dish.id,i:kind.endsWith('prep')?dish.ingredients.length:0,timer:null};
 save('session',session);page='cook';draw();
}
// The scale moves under a fixed needle. The digital readout is authoritative.
function ruler(){
 return '<div class="ruler" aria-hidden="true"><div class="strip" id="strip">'+
 Array.from({length:101},(_,i)=>'<i class="'+(i%10===0?'major':i%5===0?'half':'')+'"></i>').join('')+
 '</div><div class="needle"></div></div>';
}
function adjustKey(action,cls,symbol,label){
 return btn(action,'<span class="adjust-key">'+icon(symbol,18)+'</span>'+label,cls);
}
function timerView(s){
 const t=session.timer, run=t&&t.end>0, done=t&&t.done;
 const left=t?remaining():s.seconds;
 return '<section class="timer'+(done?' rang':'')+'">'+ruler()+
 '<div class="clockline"><b id="clock" class="'+(left>=3600?'hours':'')+'" role="timer">'+(done?'时间到了':timeText(left))+'</b>'+
 btn('timer',icon(run?'pause':done?'restart':'play',17,!run&&!done)+(run?'暂停':done?'再来':t&&t.started?'继续':'开始'),'timerbtn')+'</div>'+
 '<div class="minor">'+adjustKey('minusTime','less','minus','加快半分钟')+adjustKey('addTime','more','plus','再给半分钟')+'</div></section>';
}
function syncRuler(left){
 const strip=$('strip');
 if(!strip||!strip.style||!session)return;
 const t=session.timer;
 const total=t&&t.total||sequence(byId[session.id])[session.i].seconds||left||1;
 const ratio=Math.max(0,Math.min(1,left/total));
 strip.style.transform='translateX('+Math.round((ratio-.5)*320)+'px)';
 const less=app.querySelector('.less'), more=app.querySelector('.more');
 if(less)less.disabled=left<=30;
 if(more)more.disabled=left>604770;
}
function cook(){
 const d=dish, steps=sequence(d), i=session.i, s=steps[i], tip=advice(d,s);
 const phase=s.buy?'选购与备料':s.seconds?'计时步骤':'动手制作';
 const pic=s.buy?ingredientPic(d,i,'buyphoto'):'';
 const action=s.buy?null:analyzeStep(d,s.text,s);
 const timed=!!(s.seconds||session.timer);
 const scene=action?illustrate(action,timed):'';
 return '<header class="head">'+btn('back',icon('close'),'round','','保存并退出')+'<h2>'+safe(d.name)+'</h2>'+btn('steps',icon('list'),'round','','步骤目录')+'</header>'+
 '<div class="progress"><div style="width:'+((i+1)*100/steps.length)+'%"></div></div>'+
 '<div class="step-header"><span>'+phase+'</span><b>'+(i+1)+' <small>/ '+steps.length+'</small></b></div>'+
 '<div class="stepcard"><div class="stepbody">'+pic+
 '<h1 class="instruction '+(s.text.length>40?'long':'')+'">'+(action?highlight(s.text,action):safe(s.text))+'</h1></div>'+scene+
 (timed?timerView(s):'')+
 (tip?'<aside><h3>'+icon('bulb',20)+safe(tip[0])+'</h3>'+safe(tip[1])+'</aside>':'')+
 (s.buy?'<div class="minor extras">'+btn('jump','直接烹饪','plain',d.ingredients.length)+'</div>':'')+'</div>';
}
// Keep the same two controls mounted while the card moves or the clock changes.
function drawCooking(){
 const pane=app.querySelector('.cook-scroll');
 const index=String(session.i), last=session.i===dish.ingredients.length+dish.steps.length-1;
 if(!pane){
   const controls=btn('previous',icon('back',26),'previous','','上一步')+
     btn('advance','<span>完成，下一步'+icon('arrow')+'</span><span>完成，开饭！'+icon('check')+'</span>','primary');
   app.innerHTML='<main class="cook"><div class="cook-scroll" data-step="'+index+'">'+cook()+'</div>'+
     '<div class="bar cookbar">'+controls+'</div></main>';
 }else{
   const top=pane.dataset.step===index?pane.scrollTop:0;
   pane.dataset.step=index;
   pane.innerHTML=cook();
   pane.scrollTop=top;
 }
 const bar=app.querySelector('.cookbar');
 if(bar){
   bar.classList.toggle('last',last);
   bar.querySelector('.previous').disabled=session.i===0;
 }
}
function stepSheet(){
 modal('<h2>步骤目录</h2>'+sequence(dish).map((s,i)=>btn('jump','<small>'+(i+1)+'</small><span>'+safe(s.text)+'</span>'+(s.seconds?icon('timer',18):''),'step-link'+(session.i===i?' active':''),i)).join(''));
 const here=overlay.querySelector('.active'); if(here)here.scrollIntoView({block:'center'});
}
function finish(){
 resetTimer();session=null;save('session',null);
 const key=dish.merge||dish.id;
 for(const mark of Object.keys(checked)){
   const id=mark.split(':')[0];
   if(id===key||id===dish.id)delete checked[mark];
 }
 save('checked',checked);
 historyIds=[key].concat(historyIds.filter(id=>id!==key));save('history',historyIds);
 page='done';draw();confetti(); if(native)native.celebrate();
}
function jump(i,confirmed=false){
 if(!session||page!=='cook')return;
 const list=sequence(dish);
 if(!Number.isInteger(i)||i<0||i>list.length)return;
 if(i===session.i){dismiss();return;}
 if(!confirmed&&session.timer&&!session.timer.done&&(session.timer.end||session.timer.started)){
   confirmAction('结束这次计时？','本步骤的计时还没有结束。','停止计时并继续','forceJump',i);return;
 }
 if(i===session.i+1&&session.i<dish.ingredients.length&&!checked[dish.id+':'+session.i])updateChecks(dish.id+':'+session.i);
 dismiss();resetTimer();
 if(i===list.length){finish();return;}
 const oldStep=session.i,direction=i>oldStep?1:-1;
 const prev=app.querySelector('.stepcard');
 const oldTop=prev&&prev.getBoundingClientRect();
 session.i=i;save('session',session);draw();feedback();
 if(prev&&prev.animate&&!reduced()){
   const progress=app.querySelector('.progress div');
   progress.animate([{width:(oldStep+1)*100/list.length+'%'},{width:progress.style.width}],{duration:240,easing:'ease-out'});
   const ghost=prev;
   // Old content is visual only. Never allow duplicate timer IDs or focusable controls.
   ghost.querySelectorAll('#clock,#strip').forEach(node=>node.removeAttribute('id'));
   ghost.querySelectorAll('button').forEach(node=>node.tabIndex=-1);
   ghost.setAttribute('aria-hidden','true');
   ghost.style.cssText='position:fixed;z-index:2;pointer-events:none;top:'+oldTop.top+'px;left:'+oldTop.left+'px;width:'+oldTop.width+'px';
   document.body.appendChild(ghost);
   ghost.animate([{transform:'perspective(750px) translateX(0) rotateY(0)',opacity:1},
      {transform:'perspective(750px) translateX('+(-direction*38)+'%) rotateY('+(direction*21)+'deg) scale(.84)',opacity:0}],{duration:225,fill:'forwards',easing:'ease-in'}).onfinish=()=>ghost.remove();
   app.querySelector('.stepcard').animate([{transform:'perspective(750px) translateX('+(direction*95)+'%) rotateY('+(-direction*15)+'deg)',opacity:.35},
    {transform:'perspective(750px) translateX(0) rotateY(0)',opacity:1}],{duration:320,easing:'cubic-bezier(.18,.78,.18,1)'});
 }

}
function completed(){
 return '<div class="complete"><div class="medal">'+logo+'</div><h1>开饭啦！</h1><p>'+safe(dish.name)+'，完成了。</p>'+
 imageBox(dish,'finishpic')+'<p>记得检查炉火和电源，再慢慢享用。</p>'+
 btn('fav',icon('heart',21,isFav(dish))+(isFav(dish)?'已收藏':'收藏这道菜'),'plain',dish.merge||dish.id)+
 '<div class="bar">'+btn('tab','回到菜谱','primary','home')+'</div></div>';
}
function confetti(){
 const wrap=document.createElement('div');wrap.className='confetti';
 for(let i=0;i<65;i++){
  const piece=document.createElement('i');
  piece.style.cssText='left:'+Math.random()*100+'%;background:'+['#ff652f','#8bb576','#efb324','#70baba','#e55170'][i%5]+
  ';animation-duration:'+(1.4+Math.random()*1.5)+'s;animation-delay:'+Math.random()*0.7+'s';
  wrap.appendChild(piece);
 }
 document.body.appendChild(wrap);setTimeout(()=>wrap.remove(),4000);
}
function remaining(){
 if(!session||!session.timer)return 0;
 const t=session.timer;return t.end?Math.max(0,Math.ceil((t.end-Date.now())/1000)):t.left;
}
function refreshTimer(){
 const panel=app.querySelector('.timer');
 if(!panel)return;
 panel.outerHTML=timerView(sequence(dish)[session.i]);
 syncRuler(remaining());
}
function clockAction(action){
 const d=byId[session.id];
 const base=sequence(d)[session.i].seconds;
 const t=session.timer;
 if(!base&&!t)return;
 let run=!!(t&&t.end),left=t?remaining():base;
 if(run&&!left){tick();return;}
 let total=t&&t.total||base||left,started=!!(t&&(t.started||t.end));
 let deadline=run?t.end:0;
 if(action==='timer'){
   run=!run;
   if(t&&t.done)total=left=base||t.initial||60;
   started=true;deadline=run?Date.now()+left*1000:0;
 }else{
   const delta=action==='addTime'?30:-30;
   if(left+delta<1||left+delta>604800)return;
   left+=delta; total=t&&t.done?left:total+delta;
   if(run)deadline+=delta*1000;
   else if(t&&t.done){run=true;deadline=Date.now()+left*1000;}
 }
 if(native&&t&&t.end)native.stopTimer();
 session.timer={end:deadline,left,started,done:false,total,initial:base||(t&&t.initial)};
 if(native&&run)native.startTimer(deadline,d.name);
 save('session',session);refreshTimer();
}
function tick(){
 if(!session||!session.timer||!session.timer.end)return;
 const left=remaining();
 if(page==='cook'&&$('clock')&&$('clock').textContent!==timeText(left)){
   $('clock').textContent=timeText(left);
   $('clock').className=left>=3600?'hours':'';
   syncRuler(left);
 }
 if(left>0)return;
 const until=session.timer.end;
 session.timer={end:0,left:0,done:true,initial:session.timer.initial};
 save('session',session);
 if(native)native.elapsed(until);
 if(page==='cook'){dismiss();refreshTimer();notice('时间到了！请检查火候');}
 else {modal('<h2>时间到了！</h2><p>'+safe(byId[session.id].name)+' · 该检查火候了。</p>'+btn('resume','回到当前步骤','primary'));}
}
function refreshDay(){
 if(page==='home'&&all.length&&shownDay!==localDay())refresh();
}
window.onKitchenResume=()=>{tick();refreshDay();};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay();});
function reduced(){return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}
const views={home,search:searchPage,detail,done:completed,lucky,list:shopping,mine,about,
 likes:()=>head('我的收藏')+rows(favorites.map(id=>byId[id]),'点菜谱上的爱心，收藏想做的菜。'),
 history:()=>head('烹饪记录')+rows(historyIds.map(id=>byId[id]),'做完第一道菜后，会在这里留下记录。')};
function draw(y=0){
 stopLoop();
 const changed=document.body.dataset.page!==page;
 const hasTabs=['home','mine','lucky','list'].includes(page);
 if(page==='cook')drawCooking();
 else app.innerHTML='<main class="'+page+'">'+views[page]()+'</main>'+(hasTabs?tabs():'');
 document.body.dataset.page=page;
 if(page==='lucky')deal();
 if(page==='cook'&&$('clock'))syncRuler(session.timer?remaining():sequence(dish)[session.i].seconds);
 if(changed&&page!=='cook'&&!reduced()){
   const main=app.querySelector('main');
   if(main&&main.animate)main.animate([{opacity:.25},{opacity:1}],{duration:190,easing:'ease-out'});
 }
 if(native&&changed)native.keepAwake(page==='cook');
 if(page==='search'){
   const active=app.querySelector('.chip.active');
   if(active)active.parentNode.scrollLeft=Math.max(0,active.offsetLeft-60);
 }
 window.scrollTo(0,y);
}
function refresh(){draw(window.scrollY);}
function updateChecks(key){
 checked[key]=!checked[key];save('checked',checked);
 const el=app.querySelector('[data-action="tick"][data-arg="'+key+'"]');
 if(el){el.classList.toggle('ticked',checked[key]);el.querySelector('i').innerHTML=checked[key]?icon('check',15):'';}
}
function chooseItem(key){
 const p=key.split(':'), x=byId[p[0]].ingredients[Number(p[1])];
 modal(ingredientPic(byId[p[0]],Number(p[1]),'buyphoto')+'<h2>'+safe(x)+'</h2><p>'+safe(buyTip(byId[p[0]],Number(p[1])))+'</p>'+btn('dismiss','知道了','secondary'));
}
// Freeze the visible option the instant the finger touches Stop.
document.addEventListener('pointerdown',e=>{
 document.body.classList.remove('key-focus');
 if(page==='lucky'&&e.target.closest('[data-action="settle"]'))stopLoop();
});
function releaseStop(){
 if(page==='lucky'&&picker.rolling&&!picker.loop&&!overlay.innerHTML)deal();
}
document.addEventListener('pointercancel',releaseStop);
document.addEventListener('pointerup',releaseStop);
let nextAllowed=0;
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]'); if(!b)return;
 const a=b.dataset.action, v=b.dataset.arg||'';
 switch(a){
 case 'dismiss':dismiss();break;
 case 'back':window.appBack();break;
 case 'tab':if(v==='lucky'){startPicker(true);break;}query='';method='';source='';goto(v,false);break;
 case 'hero':swapPick();refresh();break;
 case 'mode':picker.mode=v;startPicker(true);break;
 case 'settle':settle();break;
 case 'again':startPicker(false);break;
 case 'limits':limits();break;
 case 'pickMethod':filterMethod=v;$('methodGrid').innerHTML=methodGrid();break;
 case 'applyLimits':picker.method=filterMethod;picker.text=$('contains').value.trim();dismiss();startPicker(true);break;
 case 'clearLimits':picker.method=picker.text=picker.mode='';dismiss();startPicker(true);break;
 case 'dish':openDish(byId[v]);break;
 case 'catalog':catalog();break;
 case 'likes':case 'history':case 'about':goto(a);break;
 case 'search':case 'method':
   if(overlay.innerHTML)dismiss();
   from.push({page,dish,top:window.scrollY,method,query,source,maxRows});
   method=v;query='';source='';page='search';maxRows=30;draw();if(a==='search')$('query').focus();break;
 case 'clearAll':query='';source='';method='';maxRows=30;draw();break;
 case 'filter':method=v;maxRows=30;draw();break;
 case 'source':modal('<h2>按来源筛选</h2>'+['','htc','hoc','ff'].map(s=>btn('setSource',(sources[s]||'全部来源')+(source===s?icon('check',18):''),'setting',s)).join(''));break;
 case 'setSource':source=v;maxRows=30;dismiss();draw();break;
 case 'more':maxRows+=30;refresh();break;
 case 'fav':
   favorites=isFav(byId[v])?favorites.filter(id=>id!==v):[v].concat(favorites);
   save('likes',favorites);refresh();notice(favorites.includes(v)?'已收藏':'已取消收藏');break;
 case 'original':openUrl(v);break;
 case 'basket':
   if(basket.includes(v)){goto('list');break;}
   basket.push(v);save('basket',basket);refresh();notice('已加入采购清单');break;
 case 'remove':basket=basket.filter(id=>id!==v);save('basket',basket);refresh();break;
 case 'tick':updateChecks(v);break;
 case 'pick':chooseItem(v);break;
 case 'start':begin(v);break;
 case 'resume':dismiss();begin('resume');break;
 case 'steps':stepSheet();break;
 case 'previous':if(session)jump(session.i-1);break;
 case 'advance':
   if(!session||page!=='cook'||Date.now()<nextAllowed) break;
   nextAllowed=Date.now()+300;
   jump(session.i+1);break;
 case 'jump':case 'forceJump':jump(Number(v),a==='forceJump');break;
 case 'timer':case 'minusTime':case 'addTime':if(page==='cook'&&session)clockAction(a);break;
 case 'update':if(native)native.checkUpdate();else openUrl('https://github.com/Cuoyobe/fanfan/releases/latest');break;
 }
});
document.addEventListener('input',e=>{
 if(e.target.id!=='query')return;
 query=e.target.value;maxRows=30;$('results').innerHTML=results();
});
document.addEventListener('keydown',e=>{
 document.body.classList.add('key-focus');
 if(e.key==='Escape')window.appBack();
 if(e.key==='Enter'&&e.target.tagName==='INPUT')e.target.blur();
});
function restore(data){
 byId={};
 // Keep v1.0 instructions available only to an already active session.
 data.dishes.forEach(d=>byId[d.id]=prepare(d));
 all=Object.values(byId).filter(d=>!d.merge);
 all.sort((x,y)=>x.rank-y.rank||chineseOrder(x.name,y.name));
 const upgrade=ids=>Array.from(new Set(ids.filter(id=>byId[id]).map(id=>byId[id].merge||id)));
 favorites=upgrade(favorites);basket=upgrade(basket);historyIds=upgrade(historyIds);
 initSuggestions(upgrade(read('views',[])));
 picker.recent=upgrade(read('recent',[]));
 // Never carry a positional check across two different shopping lists.
 for(const key of Object.keys(checked)){
   const [id,index]=key.split(':'), old=byId[id];
   if(!old||!old.merge)continue;
   const i=byId[old.merge].ingredients.indexOf(old.ingredients[Number(index)]);
   if(i>=0&&checked[key])checked[old.merge+':'+i]=true;
   delete checked[key];
 }
 save('basket',basket);save('likes',favorites);save('history',historyIds);save('checked',checked);
 if(session&&session.timer&&byId[session.id]){
   // A corrected warning may no longer have a countdown. Keep its step index.
   const current=sequence(byId[session.id])[session.i];
   if(!current||!current.seconds){resetTimer();save('session',session);}
   else if(session.timer.started==null)session.timer.started=true;
 }
}
async function load(){
 try{
   const r=await fetch('recipes.json'); const data=await r.json();
   restore(data);
   if(session){
     const d=byId[session.id];
     if(!d||!Number.isInteger(session.i)||session.i<0||session.i>=sequence(d).length){resetTimer();session=null;save('session',null);}
     else if(session.timer&&session.timer.started!==false){dish=d;page='cook';}
   }
   if(!session&&native)native.stopTimer();
   draw();tick();setInterval(tick,300);setInterval(refreshDay,15000);
 }catch(e){
   console.error(e);
   app.innerHTML='<div class="loading">菜谱暂时无法打开，请更新系统 WebView 后重试。</div>';
 }
}
load();
