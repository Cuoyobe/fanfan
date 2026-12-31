'use strict';
// Shopping advice is attached to each ingredient at build time. Cooking hints
// are a closed set of actions, never text from ingredient or importer notes.
const skills = [
 ['看油面','油面刚有细波纹就留意火候。冒烟先关火降温，别往油里滴水。'],
 ['看水泡','小泡缓慢上升是微沸，大泡持续翻滚才是烧开。'],
 ['清理鱼腹','去掉残留的黑膜和血污，用厨房纸吸干表面水分。'],
 ['撇去浮沫','浮沫聚拢时用勺沿水面轻轻撇走。'],
 ['腌制入味','把调料拌匀，盖好冷藏。腌过生肉的汁不要直接淋到熟菜上。'],
 ['从上汽算起','蒸汽稳定冒出后再计时，留意锅内底水。'],
 ['煎到定型','底面定型后再翻面，食材不容易碎。'],
 ['切丝','先切成厚薄相近的片，叠稳后再切成丝。'],
 ['勾芡','水淀粉下锅前再搅匀，边淋边推，汤汁能挂住食材就停。'],
 ['切丁','食材切成厚片，再切成等宽的条，最后横切成丁。'],
 ['压力锅开盖','完全泄压、安全锁落下后再开盖，不能强行打开。'],
 ['微波加热','用可微波的容器，别密封，也别放金属。'],
 ['空气炸锅','食材铺成一层，给热风留出流动的空间。'],
 ['看糖色','小火慢熬，颜色转琥珀色时留意余温，不要用手碰热糖。'],
 ['检查熟度','切开看蛋白和蛋黄是否都已凝固，未熟就继续加热。'],
 ['打发蛋白','提起打蛋器，蛋白留下短而直立的小尖角，就是干性发泡。'],
 ['卤油是什么','用花椒、辣椒、生姜等调味的油，能给卤汁增香。这一步别加成卤水汁或卤料包。']
].map(([title,body])=>({title,body}));
function buyTip(d,i) { return d.buying[i]; }
const chineseOrder=new Intl.Collator('zh-CN').compare;
const sources={htc:'HowToCook',hoc:'CookLikeHOC',ff:'饭饭原创'};
const urls={htc:'https://github.com/Anduin2017/HowToCook/blob/7263e6ed9a0defd0227151532afbd09a5cffa458/',hoc:'https://github.com/Gar-b-age/CookLikeHOC/blob/4d8e06812f501b8369bb9f00804141462f22bf7c/'};
function original(source,path){ return urls[source]+path.split('/').map(encodeURIComponent).join('/'); }
function normalize(text){
 return text.toLowerCase().replace(/\s/g,'').replace(/番茄/g,'西红柿').replace(/马铃薯/g,'土豆')
  .replace(/洋柿子/g,'西红柿').replace(/炒蛋/g,'炒鸡蛋').replace(/青葱/g,'小葱');
}
function prepare(d){
 d.feature=d.cover==null?-1:d.cover;
 d.sTitle=normalize(d.name);
 d.sTags=normalize([d.method,labels[d.method],d.category,sources[d.source],d.source==='hoc'?'老乡鸡':''].join('|'));
 d.sItems=normalize(d.ingredients.join('|'));
 d.sSteps=normalize(d.steps.map(x=>x.text).join('|'));
 if (/鱼鳃|鱼身|鱼腹|去腥|焯水|料酒/.test(d.sSteps)) d.sTags+='去腥';
 d.rank=d.feature<0 ? 20 : d.feature;
 d.sAliases=normalize((d.aliases||[]).join('|'));
 d.hints=planAdvice(d);
 return d;
}
function search(dishes, query, method, src){
 const parts=query.trim().split(/\s+/).filter(Boolean).map(normalize);
 const result=[];
 dishes.forEach(d=>{
   if (d.merge || (method && d.method!==method) || (src && d.source!==src)) return;
   let score=0;
   for(const p of parts){
     if(d.sTitle===p) score+=100;
     else if(d.sTitle.includes(p)||d.sAliases.includes(p)) score+=20;
     else if(d.sTags.includes(p)) score+=12;
     else if(d.sItems.includes(p)) score+=7;
     else if(d.sSteps.includes(p)) score+=1;
     else return;
   }
   result.push([d,score]);
 });
 return result.sort((a,b)=>b[1]-a[1]||a[0].rank-b[0].rank||chineseOrder(a[0].name,b[0].name)).map(x=>x[0]);
}
// Resolve each hint once from the actionable clause, independent of navigation.
function skillAt(d,text){
 const t=text.replace(/\s+/g,'');
 if(/(?:不要|不用|不必|无需|不用再|不需要|不建议|没有高压锅|若无|切忌)/.test(t))return -1;
 if(/(?:高压锅|压力锅).*(?:上汽|炖|加压|开盖|泄压|放气|盖盖|压\d)|(?:打开|盖上|等待|盖好).{0,4}(?:高压锅|压力锅)|等待.*泄压/.test(t)&&!/已经|完全泄压.*安全锁|熟后取出/.test(t))return 10;
 if(/取出|捞出|沥干|关火|盛出|倒掉|倒去|倒出|装盘|关掉|出锅|放凉|捡出/.test(t))return -1;
 if(!/参考|学习|准备腌|推荐腌|可以预先|调料包|腌制：将/.test(t)&&/腌(?:制|渍)?(?:约|至少|至|入味|片刻|一会|半|冷藏|[一二三四五六七八九十两\d]|过夜|[，。；,、：]|$)|冷藏腌/.test(t)
     && !/腌(?:制|渍)?(?:好|过(?!夜)|完|后|的|期间|时|中|用|所)|擦掉|冲掉|腌汁|腌水|腌渍液|腌制[，,]?(?:再|然后)/.test(t))return 4;
 if(/鱼/.test(d.name)&&!/鱼头/.test(d.name)&&!/鱼头|黑膜和血污/.test(t)&&/清洗鱼|清理鱼|处理鱼|洗净鱼|去(?:掉|除)?(?:鱼鳃|鱼腮|内脏|黑膜)|刮鳞/.test(t)&&!/检查|腌好|熟鱼/.test(t))return 2;
 if(/(?:冷水|凉水)下锅焯|焯水去(?:除)?血沫|撇(?:掉|去|净)?.{0,5}[浮血]沫/.test(t)&&!/焯(?:过|好|完|水[后过的])/.test(t))return 3;
 if(/^加入(?:[\d.]+克)?卤油[。！]?$/.test(t))return 16;
 if(/炒(?:出)?糖色|熬糖色|炒至.*焦糖色/.test(t))return 13;
 if(/(?:油温(?:升|达|加|至)|油(?:烧|加热|升温|热至)|烧油|热锅热油|[火锅]热油|^热油|加热.{0,4}油|成热|油.{0,8}(?:烧热|加热)|轻晃锅，让油铺满锅底)/.test(t)
    && !/淋|浇|流动的波纹|倒入蛋液|下入|放入|热油[拌浇]|油热后|油面.*波纹|酱油|蚝油|黄油|奶油/.test(t))return 0;
 if(/(?:把|将)?水(?:烧开|煮沸|烧至沸腾|加热至沸腾)|烧开水|水温达到|保持微沸|煮一锅水/.test(t)&&!/烧开后|煮沸后|沸水|水淀粉|蒸锅/.test(t))return 1;
 if(/上汽(?:后|再)(?:开始|计时|蒸|转)|上锅蒸|开火蒸/.test(t)&&!/蒸好|高压锅|压力锅/.test(t))return 5;
 if(/(?:下锅煎|入锅煎|煎至[一单]面)/.test(t)&&!/翻面|煎好/.test(t))return 6;
 if(/(?:开始勾芡|淋入.{0,6}水淀粉|用水淀粉勾芡|^勾芡)/.test(t)&&!/勾芡后|勾芡的/.test(t))return 8;
 if(!/切好|切[丝丁]的|切成.{0,2}[丝丁]的|倒入|放入|加入|切[丝丁]后|切碎的/.test(t)){
   if(/切(?:成细?|细)?丝/.test(t))return 7;
   if(/切(?:成小?|小)?丁/.test(t))return 9;
 }
 if(/放入微波炉(?!专用)|微波加热|微波炉(?!专用).{0,6}(?:高火|中火|加热)/.test(t))return 11;
 if(/(?:放入|放进|铺在|摆入|装入).{0,3}空气炸锅/.test(t))return 12;
 if(/(?:剥壳|鸡蛋|蛋黄).{0,6}切开检查/.test(t))return 14;
 if(/打发蛋白.*干性发泡/.test(t)&&!/尖角/.test(t))return 15;
 return -1;
}
function planAdvice(d){
 const hints=d.steps.map(()=>null);
 // Prioritize heat and pressure over optional knife technique. No adjacent cards.
 const ids=d.steps.map(s=>skillAt(d,s.text));
 const chosen=[];
 for(const id of [10,16,2,4,0,3,1,5,8,13,11,12,14,15,6,7,9]){
   const i=ids.indexOf(id);
   if(i<0||chosen.some(j=>Math.abs(i-j)<2))continue;
   const message=id===4&&!/肉|鱼|虾|鸡|鸭|牛|猪|羊|排骨/.test(d.name+d.ingredients.join(''))
       ?'让每块食材都裹上调料，盖好后冷藏腌制。':skills[id].body;
   hints[i]=[skills[id].title,message];
   chosen.push(i);
   if(chosen.length===2)break;
 }
 return hints;
}
function advice(d,s){
 if(s.buy){
   const note=buyTip(d,s.item);
   return note&&d.buying.indexOf(note)===s.item?['备料建议',note]:null;
 }
 return d.hints[d.steps.indexOf(s)]||null;
}
function sequence(d){
 return d.ingredients.map((x,i)=>({buy:x,text:'备好'+(x.match(/^[A-Za-z0-9]/)?' ':'')+x,item:i})).concat(d.steps);
}
function timeText(n) {
 n=Math.max(0,Math.ceil(n));
 const two=x=>('0'+x).slice(-2);
 return (n>=3600?Math.floor(n/3600)+':':'')+two(Math.floor(n/60)%60)+':'+two(n%60);
}
function safe(text) {
 return String(text==null?'':text).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}
