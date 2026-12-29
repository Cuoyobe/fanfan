'use strict';
// Advice is hand written. Patterns attach it to the relevant step, not every step of the dish.
const skills = [
 ['油温判断','油温|热油|油热|油面|热锅|锅热|加热.*油|成热','先看油面，再看温度。油能轻快流动、出现细波纹时即可试下少量沥干的食材。五成热约 150℃，六成热约 180℃，要准确请用耐高温的油温计。冒烟就关火降温，切勿滴水试油。','advanced/油温判断技巧'],
 ['水温判断','水开|开水|沸|烧开|水温|煮开|烧至.*水','锅底刚有小气泡时水还没有开。小泡缓慢上升是微沸，大泡不断翻滚才是滚沸。指定温度用食品温度计测，探针不要碰锅底。','learn/学习煮'],
 ['鱼怎么去腥','鱼鳃|鱼腮|鱼腹|腥|鱼身|处理鱼|清理鱼|黑膜','先请摊主去掉鳃、鳞和内脏。清理腹腔血污和黑膜，用厨房纸吸干表面水分。依菜谱加姜葱或料酒。腐败异味不能用调料掩盖。','learn/去腥'],
 ['焯水去浮沫','焯|浮沫|血沫','肉类需要去血沫时可冷水下锅，慢慢加热后撇去浮沫。青菜通常沸水下锅、短时捞出，保留脆感。焯过的肉仍需彻底煮熟。','learn/学习焯水'],
 ['腌制入味','腌|抓匀','把调料和食材拌匀，盖好后放冰箱冷藏。腌过生肉的汁液不要直接淋在熟菜上。','learn/学习腌'],
 ['蒸汽和火候','蒸锅|蒸盘|蒸汽|上汽|蒸笼|蒸制','需要上汽后计时时，等稳定蒸汽冒出再开始。加足底水，防止烧干。开盖时让蒸汽朝远离面部的方向散开。','learn/学习蒸'],
 ['煎和炒','翻炒|翻面|入锅煎|煎至','炒菜前把调料分别备齐，食材切得大小接近，受热才均匀。煎的时候先让底面定型，再轻轻翻动。','learn/学习炒与煎'],
 ['切配和用刀','切丝|切片|切块|切成|切丁|切段','砧板下垫干净的湿布防滑。扶食材的手弯曲指尖，切面贴稳砧板，再慢慢向前切。生食和熟食分板处理。','learn/学习用刀'],
 ['勾芡不结块','勾芡|水淀粉','先用凉水把淀粉搅散，下锅前再搅一次。边淋边推，分次少加，等汤汁挂在食材上就停。','advanced/辅料技巧'],
 ['凉拌的准备','凉拌|拌匀装盘','刀、砧板和容器先洗净，避免接触生肉汁。需熟制的食材先彻底煮熟。拌好尽快吃。','learn/学习凉拌'],
 ['高压锅泄压','高压锅|压力锅|泄压|排气阀','按设备说明控制装量和水量，确认排气口畅通。等待压力完全释放、安全锁落下后再开盖，切勿强开。','learn/高压力锅'],
 ['微波加热','微波炉|微波加热','选用可微波的容器，避免密封或放入金属。不要微波整颗鸡蛋或完整蛋黄。取出时当心热蒸汽。','learn/微波炉'],
 ['空气炸锅','空气炸锅','食材尽量铺成一层，按设备说明设定温度。不要单独预热空的烘焙纸，避免被吹到发热管上。','learn/空气炸锅'],
 ['炒糖色','糖色|焦糖色','小火慢慢加热，颜色变成琥珀色时留意余温。糖液很烫，不要用手碰或直接尝，也不要向热糖里猛倒冷水。','advanced/糖色的炒制'],
 ['鸡蛋挑选与熟度','打散蛋|打入.*蛋|蛋液|蛋壳|蛋黄','选在保质期内、外壳干净完整的冷藏鸡蛋。先逐颗磕进小碗。普通鸡蛋建议煮到蛋白与蛋黄都凝固，蛋类菜肴中心达到 71℃。','learn/食品安全'],
 ['生熟分开','生肉|禽肉|鸡肉|猪肉|肉馅|肉末|肉糜','生肉与熟食用不同的刀板和容器。探针插入最厚处，避开骨头。禽肉中心至少 74℃，猪牛肉馅至少 71℃，鱼肉至少 63℃。计时仅供参考。','learn/食品安全']
].map((x,i)=>({id:i,title:x[0],match:new RegExp(x[1]),body:x[2],path:'tips/'+x[3]+'.md'}));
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
 d.photo=names.indexOf(d.name);
 d.sTitle=normalize(d.name);
 d.sTags=normalize([d.method,labels[d.method],d.category,sources[d.source],d.source==='hoc'?'老乡鸡':''].join('|'));
 d.sItems=normalize(d.ingredients.join('|'));
 d.sSteps=normalize(d.steps.map(x=>x.text).join('|'));
 if (/鱼鳃|鱼身|鱼腹|去腥|焯水|料酒/.test(d.sSteps)) d.sTags+='去腥';
 d.rank=d.photo<0 ? 20 : d.photo;
 return d;
}
function search(dishes, query, method, src){
 const parts=query.trim().split(/\s+/).filter(Boolean).map(normalize);
 const result=[];
 dishes.forEach(d=>{
   if ((method && d.method!==method) || (src && d.source!==src)) return;
   let score=0;
   for(const p of parts){
     if(d.sTitle===p) score+=100;
     else if(d.sTitle.includes(p)) score+=20;
     else if(d.sTags.includes(p)) score+=12;
     else if(d.sItems.includes(p)) score+=7;
     else if(d.sSteps.includes(p)) score+=1;
     else return;
   }
   result.push([d,score]);
 });
 return result.sort((a,b)=>b[1]-a[1]||a[0].rank-b[0].rank||chineseOrder(a[0].name,b[0].name)).map(x=>x[0]);
}
function advice(d,s){
 if(s.tip) return ['这一步的小窍门',s.tip];
 if(s.buy) return ['怎么挑选',buyTip(s.buy)];
 let item=skills.find(k=>k.match.test(s.text) && (k.id!==2 || /鱼|虾|海鲜/.test(d.name)));
 if (/高压锅|压力锅|泄压/.test(s.text)) item=skills[10];
 if (item) return [item.title,item.body];
 if(s.seconds) return ['火候提醒','时间仅供参考。留意锅内变化，确认熟度后再继续。'];
 return null;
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
