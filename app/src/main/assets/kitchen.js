'use strict';
// Advice is hand written. Only action-specific hints are shown.
const skills = [
 ['油温判断','先看油面，再看温度。油能轻快流动、出现细波纹时即可试下少量沥干的食材。五成热约 150℃，六成热约 180℃，要准确请用耐高温的油温计。冒烟就关火降温，切勿滴水试油。'],
 ['水温判断','锅底刚有小气泡时水还没有开。小泡缓慢上升是微沸，大泡不断翻滚才是滚沸。指定温度用食品温度计测，探针不要碰锅底。'],
 ['鱼怎么去腥','先请摊主去掉鳃、鳞和内脏。清理腹腔血污和黑膜，用厨房纸吸干表面水分。依菜谱加姜葱或料酒。腐败异味不能用调料掩盖。'],
 ['焯水去浮沫','肉类需要去血沫时可冷水下锅，慢慢加热后撇去浮沫。青菜通常沸水下锅、短时捞出，保留脆感。焯过的肉仍需彻底煮熟。'],
 ['腌制入味','把调料和食材拌匀，盖好后放冰箱冷藏。腌过生肉的汁液不要直接淋在熟菜上。'],
 ['蒸汽和火候','需要上汽后计时时，等稳定蒸汽冒出再开始。加足底水，防止烧干。开盖时让蒸汽朝远离面部的方向散开。'],
 ['煎和炒','炒菜前把调料分别备齐，食材切得大小接近，受热才均匀。煎的时候先让底面定型，再轻轻翻动。'],
 ['切配和用刀','砧板下垫干净的湿布防滑。扶食材的手弯曲指尖，切面贴稳砧板，再慢慢向前切。生食和熟食分板处理。'],
 ['勾芡不结块','先用凉水把淀粉搅散，下锅前再搅一次。边淋边推，分次少加，等汤汁挂在食材上就停。'],
 ['凉拌的准备','刀、砧板和容器先洗净，避免接触生肉汁。需熟制的食材先彻底煮熟。拌好尽快吃。'],
 ['高压锅泄压','按设备说明控制装量和水量，确认排气口畅通。等待压力完全释放、安全锁落下后再开盖，切勿强开。'],
 ['微波加热','选用可微波的容器，避免密封或放入金属。不要微波整颗鸡蛋或完整蛋黄。取出时当心热蒸汽。'],
 ['空气炸锅','食材尽量铺成一层，按设备说明设定温度。不要单独预热空的烘焙纸，避免被吹到发热管上。'],
 ['炒糖色','小火慢慢加热，颜色变成琥珀色时留意余温。糖液很烫，不要用手碰或直接尝，也不要向热糖里猛倒冷水。'],
 ['鸡蛋挑选与熟度','选在保质期内、外壳干净完整的冷藏鸡蛋。先逐颗磕进小碗。普通鸡蛋建议煮到蛋白与蛋黄都凝固，蛋类菜肴中心达到 71℃。'],
 ['生熟分开','生肉与熟食用不同的刀板和容器。探针插入最厚处，避开骨头。禽肉中心至少 74℃，猪牛肉馅至少 71℃，鱼肉至少 63℃。计时仅供参考。']
].map(x=>({title:x[0],body:x[1]}));
const choose = [
 [/鸡蛋|鲜蛋|鹌鹑蛋|土鸡蛋/,'选冷藏、保质期内的鲜蛋。打开蛋盒检查外壳，避开裂纹、渗液和明显污渍。'],
 [/西红柿|番茄(?!酱|汁)/,'挑颜色自然、果蒂新鲜、拿起来有分量的。想炒出汁，选略有弹性、没有裂口的熟果。'],
 [/鲈鱼|鲤鱼|鲫鱼|草鱼|鱼头|鲜鱼|黄鱼|鳜鱼|鲳鱼/,'看鱼眼是否清亮、鱼鳃是否鲜红、鱼肉是否有弹性。请摊主去鳞、鳃和内脏，冷藏带回。'],
 [/虾|蟹|贝|鱿鱼|蛤蜊|鱼片|鱼肉/,'从有冷藏或冰鲜条件的摊位购买，选无异味、外包装完整的。与即食食品分开放，回家及时冷藏。'],
 [/鸡(?!精|粉|汁|油)|鸭|禽|排骨|肉|里脊|牛腩|猪|羊腿/,'选来源清晰、冷链完好的产品。检查日期和包装是否渗漏，单独装袋，回家及时冷藏。'],
 [/土豆|马铃薯/,'选表皮光滑、按起来结实的。不要买发芽、发绿或已腐烂的土豆。'],
 [/葱|青菜|菠菜|韭菜|生菜|香菜|芹菜|白菜/,'选叶片挺立、切口新鲜的，避开软烂发黄的叶子。'],
 [/豆腐|牛奶|奶油|酸奶|芝士/,'看保存条件和保质期，冷藏品最后拿。包装应密封，无鼓包或漏液。'],
 [/黄瓜|萝卜|茄子|辣椒|西葫芦|莲藕|生姜|大蒜/,'选拿在手中有分量、表面完整的，避开霉点和软烂处。'],
 [/食用油|植物油|花生油|菜籽油/,'核对油的种类和适用烹调方式。瓶口要密封，避开有哈喇味的油。'],
 [/酱|盐|糖|醋|酒|淀粉|胡椒|生抽|老抽|鸡精|味精|蚝油|香油/,'先查看家里存量，核对品种、日期和配料表。按这道菜的用量单独量好。'],
 [/水$|^水\s|饮用水/,'准备可直接用于烹调的干净饮用水。'],
 [/锅|刀|筷子|勺子|碗|烤箱|纸巾/,'先检查家里的厨具，使用前清洗干净，确认材质适合这道菜。']
];
function buyTip(item) {
 const found=choose.find(pair=>pair[0].test(item));
 return found ? found[1] : '先看家里有没有。按清单备足用量，选购时检查新鲜度、包装和保存条件。';
}
const names=['西红柿炒鸡蛋','简易红烧肉','清蒸鲈鱼','麻婆豆腐','家常炒鸡蛋','鸡蛋羹','酸辣土豆丝','蛋炒饭','凉拌黄瓜'];
const chineseOrder=new Intl.Collator('zh-CN').compare;
const sources={htc:'HowToCook',hoc:'CookLikeHOC',ff:'饭饭原创'};
const urls={htc:'https://github.com/Anduin2017/HowToCook/blob/7263e6ed9a0defd0227151532afbd09a5cffa458/',hoc:'https://github.com/Gar-b-age/CookLikeHOC/blob/4d8e06812f501b8369bb9f00804141462f22bf7c/'};
function original(source,path){ return urls[source]+path.split('/').map(encodeURIComponent).join('/'); }
function normalize(text){
 return text.toLowerCase().replace(/\s/g,'').replace(/番茄/g,'西红柿').replace(/马铃薯/g,'土豆')
  .replace(/洋柿子/g,'西红柿').replace(/炒蛋/g,'炒鸡蛋').replace(/青葱/g,'小葱');
}
function prepare(d){
 d.feature=names.indexOf(d.name);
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
// Plan against the recipe, not the current render or the user's tap history.
function skillAt(d,text){
 const t=text.replace(/\s+/g,'');
 const spent=/取出|捞出|倒[掉去出]|沥干|去掉|丢弃|擦掉|擦干|冲掉|腌(?:制)?(?:好|过|完|后|的|期间|时[间候]|中|用|所)|腌料|腌汁|腌水|腌渍液/;
 const startMarinade=/腌(?:制|渍)?(?:约|至少|至|入味|片刻|一会|半|冷藏|[一二三四五六七八九十两\d]|过夜|[，。；,、：]|$)|冷藏腌/;
 if(/高压锅|压力锅|泄压|排气阀/.test(t)&&!/取出|盛出/.test(t))return 10;
 if(!spent.test(t)&&startMarinade.test(t))return 4;
 if(/鱼/.test(d.name)&&/去腥|刮鳞|去鳞|鱼鳃|鱼腮|黑膜|清理鱼|处理鱼|清洗鱼|洗净鱼|去内脏/.test(t)&&!/(?:腌|蒸|煎|熟)好|腌制后|倒掉/.test(t))return 2;
 if(/焯(?:水|烫|一下|[0-9])|撇.*[浮血]沫/.test(t)&&!/焯(?:过|好|完|熟的|水[后过的])|捞出/.test(t))return 3;
 if(/油温|热锅|热油|油热|油面|油烧|烧油|加热.{0,6}油|成热|油.{0,5}加热/.test(t)&&!/淋|浇|关火|捞出/.test(t))return 0;
 if(/烧开|水开|水沸|水温|煮沸|煮开|微沸|大火烧至/.test(t)&&!/倒掉|捞出|关火|放凉/.test(t))return 1;
 if(/蒸锅|上汽|蒸制|上锅蒸|蒸笼/.test(t)&&!/取出|关火|掀开|蒸好|蒸熟的/.test(t))return 5;
 if(/煎至|下锅煎|入锅煎|大火翻炒|快速翻炒/.test(t))return 6;
 if(/切(?:丝|片|块|成|丁|段)/.test(t)&&!/切(?:好|过)|切[丝片块丁段]的|倒入|放入|加入/.test(t))return 7;
 if(/勾芡|淋入.*水淀粉|调.*水淀粉/.test(t))return 8;
 if(/凉拌/.test(t)&&!/装盘|成品/.test(t))return 9;
 if(/放入微波炉|微波加热|微波炉.{0,6}(?:高火|中火|加热)/.test(t))return 11;
 if(/空气炸锅/.test(t)&&!/取出|拿出/.test(t))return 12;
 if(/炒(?:出)?糖色|熬糖色|炒至.*焦糖色/.test(t))return 13;
 if(/(?:打入|磕入|打散).{0,8}(?:鸡蛋|蛋液)/.test(t))return 14;
 if(/(?:清理|处理|切开|切碎|洗净).{0,4}(?:生肉|禽肉|鸡肉|猪肉|肉馅)/.test(t))return 15;
 return -1;
}
function planAdvice(d){
 const used=new Set(),bodies=new Set();
 return d.steps.map(s=>{
   const id=skillAt(d,s.text);
   let entry=null;
   const generic=s.tip&&s.tip.startsWith('从时间范围');
   if(s.tip&&!generic&&!bodies.has(s.tip)){

     entry=['小贴士',s.tip];
     if(id>=0)used.add(id);
   }else if(id>=0&&!used.has(id)){
     used.add(id);
     entry=[skills[id].title,skills[id].body];
   }
   if(entry)bodies.add(entry[1]);
   return entry;
 });
}
function advice(d,s){
 if(s.buy){
   const note=buyTip(s.buy);
   return d.ingredients.slice(0,s.item).some(x=>buyTip(x)===note)?null:['怎么挑选',note];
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
