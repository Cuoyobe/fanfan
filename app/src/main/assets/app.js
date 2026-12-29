'use strict';
const app=document.getElementById('app'), overlay=document.getElementById('overlay');
const native=window.Kitchen;
const version=native?native.version():'1.0.0';
const read=(k,v)=>{try{return JSON.parse(localStorage.getItem('ff.'+k))||v;}catch(e){return v;}};
function save(k,v){try{localStorage.setItem('ff.'+k,JSON.stringify(v));}catch(e){notice('本机没有可用存储空间，进度未保存');}}
let all=[], refs=[], byId={}, page='home', dish, hero=0, from=[], query='', method='', source='', maxRows=30, currentTip=0;
let favorites=read('likes',[]), basket=read('basket',[]), checked=read('checked',{}), historyIds=read('history',[]);
let session=read('session',null), toastTask;
const $=id=>document.getElementById(id);
const isFav=d=>favorites.includes(d.id);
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
function openDish(d){from.push({page,dish,top:window.scrollY,method,query,source,maxRows});dish=d;page='detail';draw();}
function modal(content){
 overlay.innerHTML='<div class="shade" data-action="dismiss"></div><section class="sheet" role="dialog" aria-modal="true">'+
 btn('dismiss',icon('close'),'round x','','关闭')+content+'</section>';
 document.body.classList.add('fixed');
}
function dismiss(){overlay.innerHTML='';document.body.classList.remove('fixed');}
function confirmAction(title,description,label,action,arg=''){
 modal('<h2>'+safe(title)+'</h2><p>'+safe(description)+'</p>'+btn(action,label,'primary',arg)+btn('dismiss','取消','plain wide'));
}
window.appBack=()=>{
 if(overlay.innerHTML){dismiss();return true;}
 if(page==='cook'){page='detail';draw();return true;}
 if(from.length){
   const last=from.pop(); ({page,dish,query,method,source,maxRows}=last);draw(last.top);return true;
 }
 if(page!=='home'){goto('home',false);return true;}
 return false;
};
function tabs(){
 return '<nav>'+[['home','recipes','菜谱'],['tips','book','技巧'],['list','cart','清单'],['mine','person','我的']].map(t=>
 btn('tab',icon(t[1],24)+'<span>'+t[2]+'</span>'+(t[0]==='list'&&basket.length?'<b></b>':''),page===t[0]?'active':'',t[0])).join('')+'</nav>';
}
function imageBox(d,cls=''){
 if(d.photo>=0) return '<div aria-hidden="true" class="photo '+cls+'" style="--x:'+d.photo%3*50+'%;--y:'+Math.floor(d.photo/3)*50+'%"></div>';
 return '<div aria-hidden="true" class="art '+cls+'">'+illustration(d.method)+'</div>';
}
function heart(d,cls='') {
 return btn('fav',icon('heart',21,isFav(d)),'round like '+cls+(isFav(d)?' liked':''),d.id,isFav(d)?'取消收藏':'收藏');
}
function subtitle(d){return safe(labels[d.method])+'<em>·</em>'+d.steps.length+' 步<em>·</em>'+sources[d.source];}
function row(d) {
 return '<div class="row">'+btn('dish',imageBox(d,'thumb')+'<span><strong>'+safe(d.name)+'</strong><small>'+subtitle(d)+'</small></span>','row-main',d.id)+heart(d)+'</div>';
}
function rows(list,none='暂时没有菜谱'){
 return list.length?list.map(row).join(''):empty(none);
}
function empty(msg){return '<div class="empty">'+logo+'<p>'+safe(msg)+'</p></div>';}
function section(title,action='catalog',text='查看全部',arg=''){
 return '<div class="section"><h2>'+title+'</h2>'+btn(action,text+icon('right',16),'plain',arg)+'</div>';
}
function resume(){
 if(!session) return '';
 const d=byId[session.id];
 return btn('resume',icon('play',17,true)+'<span>继续做 · '+safe(d.name)+'</span><small>第 '+(session.i+1)+' 步</small>'+icon('right',16),'resume');
}
function home(){
 const featured=names.map(n=>all.find(d=>d.name===n)).filter(Boolean);
 const pick=featured[hero%featured.length];
 const cards=featured.filter(d=>d.id!==pick.id);
 return '<div class="brand"><h1>'+logo+'饭饭</h1>'+btn('random',icon('shuffle',18)+'随机吃点','shuffle')+'</div>'+
 btn('search',icon('search')+'搜菜名、食材或做法','searchbar')+resume()+
 '<div class="hero">'+btn('dish',imageBox(pick,'full')+'<span class="shade-photo"></span><span class="feature">'+icon('star',16,true)+'今日推荐</span><div class="covertext"><strong>'+safe(pick.name)+'</strong><span>'+labels[pick.method]+'<em>·</em>'+pick.ingredients.length+' 项备料<em>·</em>'+pick.steps.length+' 步</span></div>','hero-open',pick.id)+
 btn('hero',icon('restart',16)+'换一道','swap')+heart(pick,'onphoto')+'</div>'+
 section('按做法找菜','catalog','全部做法')+
 '<div class="methods">'+['炒','煮','炖','蒸','煎','炸','拌','全部'].map(k=>btn('method',illustration(k)+'<span>'+labels[k]+'</span>','method',k==='全部'?'':k)).join('')+'</div>'+
 section('家常好菜','method','全部菜谱')+
 '<div class="cards">'+cards.map(d=>'<div class="card">'+btn('dish',imageBox(d,'cardpic')+'<strong>'+safe(d.name)+'</strong><small>'+labels[d.method]+'<em>·</em>'+d.steps.length+' 步</small>','cardbtn',d.id)+heart(d,'onphoto')+'</div>').join('')+'</div>';
}
function catalog(){
 return head('全部做法')+'<div class="catalog">'+Object.keys(labels).map(k=>{
  const m=k==='全部'?'':k, count=all.filter(d=>!m||d.method===m).length;
  return btn('method',illustration(k)+'<span><strong>'+labels[k]+'</strong><small>'+count+' 道</small></span>','cat',m);
 }).join('')+'</div>'+btn('ref','查看配料与商品索引（'+refs.length+'）'+icon('right',17),'plain wide');
}
function chip(a,t,v,active){return btn(a,safe(t),'chip'+(active?' active':''),v);}
function results(){
 const list=search(all,query,method,source);
 const related=query.trim()?skills.filter(s=>normalize(s.title).includes(normalize(query))||normalize(s.body).includes(normalize(query))):[];
 const retail=query.trim()?refs.filter(r=>normalize(r.name).includes(normalize(query))):[];
 return (related.length?'<div class="related">'+related.slice(0,3).map(s=>btn('skill',icon('bulb',18)+s.title,'plain',s.id)).join('')+'</div>':'')+
 (retail.length?btn('ref','配料与商品中还找到 '+retail.length+' 条'+icon('right',17),'plain',query):'')+
 '<div class="section"><h2>'+safe(method?labels[method]:'全部菜谱')+' <small>'+list.length+' 道</small></h2>'+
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
   return '<div class="ingredient">'+btn('tick','<i>'+(done?icon('check',15):'')+'</i><span>'+safe(x)+'</span>',done?'ticked':'',key)+btn('pick',icon('bulb',19),'hint',key,'挑选建议')+'</div>';
 }).join('')+'</div>';
}
function attribution(d){return d.source==='ff'?'<small>饭饭原创 · 家庭版</small>':btn('original',sources[d.source]+' · 查看原文 '+icon('link',16),'plain',original(d.source,d.path));}
function detail(){
 const d=dish, started=session&&session.id===d.id, cart=basket.includes(d.id);
 return head('菜谱详情',heart(d))+imageBox(d,'banner')+'<h1 class="dish-name">'+safe(d.name)+'</h1>'+
 '<small class="meta">'+subtitle(d)+'</small>'+
 (d.intro?'<p>'+safe(d.intro)+'</p>':'')+(d.notes?'<details '+(d.source==='hoc'?'open':'')+'><summary>制作前须知</summary><p>'+safe(d.notes)+'</p></details>':'')+
 section('备料清单','basket',cart?'已加入清单':'＋ 加入清单',d.id)+ingredientList(d)+
 '<div class="detail-source">'+attribution(d)+'</div>'+
 '<div class="bar">'+btn('start',started?'继续第 '+(session.i+1)+' 步':'从选购开始','primary',started?'resume':'buy')+
 btn('start',started?'重新开始':'已备齐，直接下厨','plain wide',started?'restart':'prep')+'</div>';
}
function tips(){
 return '<h1>厨房技巧</h1><div class="searchbar">'+icon('search')+'<input aria-label="搜索技巧" id="skillQuery" type="search" placeholder="去腥、判断油温、焯水…" value="'+safe(query)+'"></div><div id="tipResults">'+tipRows()+'</div>';
}
function tipRows(){
 const list=skills.filter(s=>normalize(s.title+s.body).includes(normalize(query)));
 return list.length?list.map(s=>btn('skill','<span class="tiny">'+String(s.id+1).padStart(2,'0')+'</span><strong>'+s.title+'</strong>'+icon('right',17),'setting',s.id)).join(''):empty('试试搜「油温」或「去腥」');
}
function skillView(){
 const s=skills[currentTip];
 return head('厨房技巧')+'<article><span class="bigicon">'+icon('bulb',45)+'</span><h1>'+s.title+'</h1><p>'+s.body+'</p>'+
 btn('original','参考 HowToCook '+icon('link',16),'plain',original('htc',s.path))+'</article>'+section('试试这些菜','method','全部菜谱')+
 rows(all.filter(d=>d.steps.some(x=>s.match.test(x.text))).slice(0,8));
}
function refRows(){
 const list=refs.filter(r=>normalize(r.name+r.category+r.ingredients.join('')).includes(normalize(query)));
 return list.map(r=>'<details><summary>'+safe(r.name)+'</summary><p>'+safe(r.reason)+'</p><p>'+safe(r.ingredients.join('、'))+'</p>'+attribution({...r,source:'hoc'})+'</details>').join('')||empty('没有匹配项目');
}
function refView(){return head('配料与商品索引')+'<p>这些条目只有配料或缺少适用的家庭制作条件，供选购时查阅。</p><div class="searchbar">'+icon('search')+'<input id="refQuery" aria-label="搜索配料" type="search" value="'+safe(query)+'" placeholder="搜索名称或成分"></div><div id="refResults">'+refRows()+'</div>';}
function shopping(){
 return '<h1>采购清单</h1>'+(!basket.length?empty('把想做的菜加入清单，买菜时就能逐项勾选。')+btn('tab','去选一道菜','secondary','home'):
 basket.map(id=>{const d=byId[id];return '<div class="shop-block">'+section(safe(d.name),'remove','移除',id)+ingredientList(d)+btn('dish','查看做法 '+icon('right',16),'plain wide',id)+'</div>';}).join(''));
}
function mine(){
 return '<h1>我的厨房</h1>'+resume()+'<div class="numbers">'+btn('likes','<b>'+favorites.length+'</b>收藏菜谱')+btn('history','<b>'+historyIds.length+'</b>做过的菜')+'</div>'+
 [['likes','heart','我的收藏'],['history','clock','烹饪记录'],['ref','book','配料与商品索引'],['update','download','检查更新'],['about','bulb','关于饭饭']].map(t=>btn(t[0],icon(t[1],21)+'<strong>'+t[2]+'</strong>'+(t[0]==='update'?'<small>v'+safe(version)+'</small>':'')+icon('right',17),'setting')).join('')+
 '<div class="signature">'+logo+'饭饭 · v'+safe(version)+'</div>';
}
function about(){return head('关于饭饭')+'<article>'+logo+'<h1>饭饭 v'+safe(version)+'</h1><p>收录 '+all.length+' 道可跟做菜谱、'+skills.length+' 篇厨房技巧与 '+refs.length+' 条配料和商品资料。</p><p>菜谱来自 HowToCook（Unlicense）、饭饭原创，以及参考 CookLikeHOC 公开用料与工艺数据独立编写的家庭做法。非品牌官方产品，配图为 AI 示意。</p><p>计时是参考值，食材大小、灶具及海拔会影响熟度。肉、蛋和水产充分加热，留意过敏原，使用明火时请勿离开。后台系统省电可能延迟提醒。</p><p>菜谱和个人记录保存在本机。仅在检查更新或打开外部链接时访问 GitHub。</p>'+btn('original','GitHub · Cuoyobe/fanfan '+icon('link',16),'plain','https://github.com/Cuoyobe/fanfan/')+'</article>';}
function resetTimer(){
 if(native) native.stopTimer();
 if(session) session.timer=null;
}
function begin(kind){
 if(kind==='resume' && session){dish=byId[session.id];page='cook';draw();return;}
 if(session && !kind.startsWith('yes-')){
   confirmAction('重新开始做菜？','会替换「'+byId[session.id].name+'」的进度并停止原有计时。','确定开始','start','yes-'+kind);
   return;
 }
 dismiss();resetTimer();
 session={id:dish.id,i:kind.endsWith('prep')?dish.ingredients.length:0,timer:null};
 save('session',session);page='cook';draw();
}
function timerView(s){
 const t=session.timer, run=t&&t.end>0, done=t&&t.done;
 const left=remaining() || (t?0:s.seconds);
 return '<section class="timer'+(done?' rang':'')+'">'+
 '<div class="clockline">'+icon(done?'check':'timer',26)+'<b id="clock">'+(done?'时间到了':timeText(left))+'</b>'+
 btn('timer',icon(run?'pause':done?'restart':'play',17,!run&&!done)+(run?'暂停':done?'重计':t?'继续':'开始'),'timerbtn')+'</div>'+
 '<div class="minor">'+btn('reset','重置','plain')+btn('addTime','＋30 秒','plain')+btn('custom','调整时间','plain')+'</div>'+
 '<small>'+(done?'检查熟度，合适了再进入下一步。':'保持在前台，提醒更准时。')+'</small></section>';
}
function cook(){
 const d=dish, steps=sequence(d), i=session.i, s=steps[i], tip=advice(d,s);
 const phase=s.buy?'选购与备料':s.seconds?'计时步骤':'动手制作';
 return '<header class="head">'+btn('back',icon('close'),'round','','保存并退出')+'<h2>'+safe(d.name)+'</h2>'+btn('steps',icon('list'),'round','','步骤目录')+'</header>'+
 '<div class="progress"><div style="width:'+((i+1)*100/steps.length)+'%"></div></div>'+
 '<div class="step-header"><span>'+phase+'</span><b>'+(i+1)+' <small>/ '+steps.length+'</small></b></div>'+
 '<div class="stepbody">'+(!s.seconds&&!session.timer?'<div class="stepart">'+(s.buy?icon('cart',46):illustration(d.method))+'</div>':'')+
 '<h1 class="instruction '+(s.text.length>40?'long':'')+'">'+safe(s.text)+'</h1></div>'+
 (s.seconds||session.timer?timerView(s):'')+
 (tip?'<aside><h3>'+icon('bulb',20)+safe(tip[0])+'</h3>'+safe(tip[1])+'</aside>':'')+
 '<div class="minor extras">'+(s.buy?btn('jump','材料齐了，跳到制作','plain',d.ingredients.length):btn('ingredients',icon('cart',16)+' 用料','plain'))+
 (!s.seconds&&!session.timer?btn('custom',icon('timer',16)+' 计时','plain'):'')+'</div>'+
 '<div class="bar cookbar">'+(i>0?btn('jump',icon('back',26),'previous',i-1,'上一步'):'')+
 btn('advance',i===steps.length-1?'完成，开饭！'+icon('check'):'完成，下一步'+icon('arrow'),'primary')+'</div>';
}
function stepSheet(){
 modal('<h2>步骤目录</h2>'+sequence(dish).map((s,i)=>btn('jump','<small>'+(i+1)+'</small><span>'+safe(s.text)+'</span>'+(s.seconds?icon('timer',18):''),'step-link'+(session.i===i?' active':''),i)).join(''));
 const here=overlay.querySelector('.active'); if(here)here.scrollIntoView({block:'center'});
}
function finish(){
 resetTimer();session=null;save('session',null);
 historyIds=[dish.id].concat(historyIds.filter(id=>id!==dish.id));save('history',historyIds);
 page='done';draw();confetti(); if(native)native.celebrate();
}
function jump(i,confirmed=false){
 if(!session||page!=='cook')return;
 const list=sequence(dish);
 if(i<0||i>list.length)return;
 if(!confirmed&&session.timer&&!session.timer.done){
   confirmAction('结束这次计时？','本步骤的计时还没有结束。','停止计时并继续','forceJump',i);return;
 }
 if(i===session.i+1&&session.i<dish.ingredients.length&&!checked[dish.id+':'+session.i])updateChecks(dish.id+':'+session.i);
 dismiss();resetTimer();
 if(i===list.length){finish();return;}
 session.i=i;save('session',session);draw();
}
function completed(){
 return '<div class="complete"><div class="medal">'+logo+'</div><h1>开饭啦！</h1><p>'+safe(dish.name)+'，完成了。</p>'+
 imageBox(dish,'finishpic')+'<p>记得检查炉火和电源，再慢慢享用。</p>'+
 btn('fav',icon('heart',21,isFav(dish))+(isFav(dish)?'已收藏':'收藏这道菜'),'plain',dish.id)+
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
function clockAction(action,n){
 const d=byId[session.id];
 const duration=sequence(d)[session.i].seconds||60;
 let t=session.timer||{end:0,left:duration,done:false};
 if(action==='reset') {resetTimer();}
 else {
  let run=!!t.end, left=remaining();
  if(action==='timer'){
   if(run&&!left){tick();return;}
   run=!run;left=left||t.initial||duration;
  }
  if(action==='addTime'){left=Math.min(604800,(session.timer?left:duration)+30);}
  if(action==='set'){left=n;run=true;t.initial=n;}
  if(native) native.stopTimer();
  session.timer={end:run?Date.now()+left*1000:0,left,done:false,initial:t.initial||duration};
  if(native&&run)native.startTimer(session.timer.end,d.name);
 }
 save('session',session);dismiss();draw();
}
function tick(){
 if(!session||!session.timer||!session.timer.end)return;
 const left=remaining();
 if($('clock'))$('clock').textContent=timeText(left);
 if(left>0)return;
 const until=session.timer.end;
 session.timer={end:0,left:0,done:true,initial:session.timer.initial};
 save('session',session);
 if(native)native.elapsed(until);
 if(page==='cook'){dismiss();draw();notice('时间到了！请检查火候');}
 else {modal('<h2>时间到了！</h2><p>'+safe(byId[session.id].name)+' · 该检查火候了。</p>'+btn('resume','回到当前步骤','primary'));}
}
window.onKitchenResume=tick;
function adjust(){
 const n=remaining()||sequence(dish)[session.i].seconds||60;
 modal('<h2>设置计时</h2><div class="adjust"><input type="number" inputmode="numeric" id="mins" aria-label="分钟" min="0" max="10080" value="'+Math.floor(n/60)+'">分<input type="number" inputmode="numeric" id="secs" aria-label="秒" min="0" max="59" value="'+n%60+'">秒</div>'+btn('set','开始计时','primary'));
}
const views={home,catalog,search:searchPage,detail,ref:refView,cook,done:completed,tips,skill:skillView,list:shopping,mine,about,
 likes:()=>head('我的收藏')+rows(favorites.map(id=>byId[id]),'点菜谱上的爱心，收藏想做的菜。'),
 history:()=>head('烹饪记录')+rows(historyIds.map(id=>byId[id]),'做完第一道菜后，会在这里留下记录。')};
function draw(y=0){
 const hasTabs=['home','mine','tips','list'].includes(page);
 app.innerHTML='<main class="'+page+'">'+views[page]()+'</main>'+(hasTabs?tabs():'');
 document.body.dataset.page=page;
 if(native)native.keepAwake(page==='cook');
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
 modal('<h2>'+safe(x)+'</h2><p>'+safe(buyTip(x))+'</p>'+btn('dismiss','知道了','secondary'));
}
let nextAllowed=0;
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]'); if(!b)return;
 const a=b.dataset.action, v=b.dataset.arg||'';
 switch(a){
 case 'dismiss':dismiss();break;
 case 'back':window.appBack();break;
 case 'tab':query='';method='';source='';goto(v,false);break;
 case 'hero':hero++;refresh();break;
 case 'random':openDish(all[Math.floor(Math.random()*all.length)]);break;
 case 'dish':openDish(byId[v]);break;
 case 'catalog':case 'likes':case 'history':case 'about':goto(a);break;
 case 'ref':{
   const old=query;goto('ref');from[from.length-1].query=old;query=v;draw();break;
 }
 case 'skill':currentTip=Number(v);goto('skill');break;
 case 'search':case 'method':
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
 case 'ingredients':modal('<h2>本菜用料</h2>'+dish.ingredients.map(t=>'<p>'+safe(t)+'</p>').join(''));break;
 case 'steps':stepSheet();break;
 case 'advance':
   if(Date.now()<nextAllowed) break;
   nextAllowed=Date.now()+300;
   jump(session.i+1);break;
 case 'jump':case 'forceJump':jump(Number(v),a==='forceJump');break;
 case 'timer':case 'reset':case 'addTime':clockAction(a);break;
 case 'custom':adjust();break;
 case 'set':{
   const x=Number($('mins').value),y=Number($('secs').value),n=x*60+y;
   if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||y>59||n<1||n>604800) notice('请设置 1 秒至 7 天，秒数须小于 60');
   else clockAction('set',n);
   break;
 }
 case 'update':if(native)native.checkUpdate();else openUrl('https://github.com/Cuoyobe/fanfan/releases/latest');break;
 }
});
document.addEventListener('input',e=>{
 const target={query:['results',results],skillQuery:['tipResults',tipRows],refQuery:['refResults',refRows]}[e.target.id];
 if(!target)return;
 query=e.target.value;maxRows=30;$(target[0]).innerHTML=target[1]();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')window.appBack();
 if(e.key==='Enter'&&e.target.tagName==='INPUT')e.target.blur();
});
async function load(){
 try{
   const r=await fetch('recipes.json'); const data=await r.json();
   all=data.dishes.map(prepare);refs=data.reference;all.forEach(d=>byId[d.id]=d);
   all.sort((x,y)=>x.rank-y.rank||chineseOrder(x.name,y.name));
   basket=basket.filter(id=>byId[id]);favorites=favorites.filter(id=>byId[id]);historyIds=historyIds.filter(id=>byId[id]);
   if(session){
     const d=byId[session.id];
     if(!d||!Number.isInteger(session.i)||session.i<0||session.i>=sequence(d).length){resetTimer();session=null;save('session',null);}
     else if(session.timer){dish=d;page='cook';}
   }
   if(!session&&native)native.stopTimer();
   draw();tick();setInterval(tick,300);
 }catch(e){
   console.error(e);
   app.innerHTML='<div class="loading">菜谱暂时无法打开，请更新系统 WebView 后重试。</div>';
 }
}
load();
