// No network and no third-party test packages. Run node --test tests/kitchen.test.cjs.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const base=path.resolve(__dirname,'..');
const js=name=>fs.readFileSync(path.join(base,'app/src/main/assets',name+'.js'),'utf8');
const data=name=>JSON.parse(fs.readFileSync(path.join(base,'data',name+'.json'),'utf8'));
const {execFileSync}=require('node:child_process');
execFileSync(process.env.PYTHON||'python',['tools/pack.py'],{cwd:base});
const {dishes}=JSON.parse(fs.readFileSync(path.join(base,'app/src/main/assets/recipes.json'),'utf8'));
function boot(){
 let now=1700000000000;
 const calls=[], events={}, storage=new Map(), node={innerHTML:'',classList:{add(){},remove(){}},dataset:{},querySelector(){return null;}};
 const host={version:()=>'1.2.2',keepAwake(){},startTimer:(...args)=>calls.push(['start',...args]),
  stopTimer:()=>calls.push(['stop']),elapsed:until=>calls.push(['elapsed',until]),
  celebrate:()=>calls.push(['finish']),checkUpdate:()=>calls.push(['update']),stepFeedback:()=>calls.push(['buzz'])};
 const ctx=vm.createContext({window:{crypto:require('node:crypto').webcrypto,Kitchen:host,scrollTo(){},scrollY:0},
   document:{body:{...node,appendChild(){}},createElement:()=>({style:{},appendChild(){}}),getElementById:()=>node,addEventListener:(name,cb)=>events[name]=cb},
   setTimeout(){},clearTimeout(){},Date:class extends Date{static now(){return now}},console,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},dishes});
 const run=code=>vm.runInContext(code,ctx);
 run(js('icons')+'\n'+js('kitchen')+'\n'+js('planner')+'\n'+js('recommendations')+'\n'+js('actions')+'\n'+js('scenes')+'\n'+js('app').replace(/\nload\(\);\s*$/,'')+
  '\nrestore({dishes});');
 const click=(action,arg)=>events.click({target:{closest:()=>({dataset:{action,arg}})}});
 return {run,calls,click,advance:n=>{now+=n;run('tick()');}};
}
test('full offline catalogue, names, ingredient aliases, techniques and sources',()=>{
 const {run}=boot();
 assert.equal(run('all.length'),603);
 assert.equal(run("search(all,'番茄炒蛋')[0].name"),'西红柿炒鸡蛋');
 assert.equal(run("search(all,'鸡蛋 葱','炒').some(d=>d.id==='ff-egg')"),true);
 assert.equal(run("search(all,'清蒸鲈鱼')[0].method"),'蒸');
 assert.equal(run("search(all,'去腥').some(d=>d.name==='清蒸鲈鱼')"),true);
 assert.equal(run("search(all,'','','hoc').length"),230);
 assert.equal(run('all.every(d=>sequence(d).length===d.steps.length+d.ingredients.length)'),true);
 assert.equal(run('all.every(d=>row(d).length>50)'),true);
 assert.equal(run('all.filter(d=>d.feature>=0).length===9'),true);
 assert.match(run("buyTip(byId['ff-egg'],0)"),/裂纹/);
 assert.match(run("safe('<img src=x>')"),/^&lt;img/);
 assert.match(run("timeText(420)"),/^07:00$/);
 assert.equal(run("timeText(3601)"),'1:00:01');
});
test('navigation, purchase, pause, resume, skip protection, elapsed once, restart, completion',()=>{
 const {run,calls,click,advance}=boot();
 click('dish','ff-boil');click('start','buy');
 assert.match(run('cook()'),/选购与备料/);
 click('jump','7');
 assert.match(run('cook()'),/07:00/);
 click('timer');advance(1500);
 assert.equal(run('remaining()'),419);
 click('timer');advance(5000);
 assert.equal(run('remaining()'),419);
 click('timer');click('advance');
 assert.equal(run('session.i'),7);
 click('dismiss');advance(419000);advance(1000);
 assert.equal(run('session.timer.done'),true);
 assert.equal(calls.filter(c=>c[0]==='elapsed').length,1);
 assert.match(run('cook()'),/时间到了/);
 click('timer');assert.equal(run('remaining()'),420);click('timer');
 click('jump','10');click('forceJump','10');click('advance');
 assert.equal(run('page'),'done');
 assert.equal(run('session'),null);
 assert.equal(calls.at(-1)[0],'finish');
 click('update');
 assert.equal(calls.at(-1)[0],'update');
});
test('favorite and checklist persist; a second dish cannot silently overwrite a session',()=>{
 const {run,click}=boot();
 click('dish','ff-egg');click('fav','ff-egg');click('basket','ff-egg');
 assert.equal(run("read('basket',[])[0]"),'ff-egg');
 assert.equal(run("read('likes',[])[0]"),'ff-egg');
 click('start','prep');
 assert.equal(run('session.i'),4);
 click('back');click('back');click('dish','ff-boil');click('start','buy');
 assert.equal(run("read('session',null).id"),'ff-egg');
 click('start','yes-buy');
 assert.equal(run("read('session',null).id"),'ff-boil');
});

test('one title per dish, alias lookup, preserve v1.0 session without index migration',()=>{
 const {run}=boot();
 assert.equal(run('new Set(all.map(d=>d.name)).size'),603);
 for(const name of ['西红柿炒鸡蛋','酸辣土豆丝','剁椒鱼头','茶叶蛋']){
   assert.equal(run("all.filter(d=>d.name==='"+name+"').length"),1);
 }
 assert.equal(run("search(all,'米饭').some(d=>d.name==='电饭煲蒸米饭')"),true);
 run("const old=dishes.find(d=>d.name==='酸辣土豆丝'&&d.merge);favorites=[old.id,old.merge];historyIds=basket=[old.id];session={id:old.id,i:4,timer:null};restore({dishes});begin('resume')");
 assert.equal(run("favorites.length===1&&historyIds[0]===old.merge&&basket[0]===old.merge&&dish.id===old.id&&session.i===4"),true);
});
test('prompts respect the active operation and never repeat in the same dish',()=>{
 const {run}=boot();
 assert.equal(run("all.every(d=>{const tips=d.hints.filter(Boolean).map(t=>t[1]);return tips.length===new Set(tips).size;})"),true);
 assert.equal(run("skillAt({name:'鱼'},'用姜和料酒腌制 20 分钟')"),4);
 for(const s of ['把腌制好的鱼取出','倒掉腌制的水','把腌汁倒掉，取出鱼','腌过的肉放回锅中','腌制期间准备葱姜','倒掉卤水','取出腌鱼，沥干','把腌好的肉切成片']){
   assert.notEqual(run("skillAt({name:'鱼'},'"+s+"')"),4);
 }
 assert.equal(run("skillAt({name:'水煮鱼'},'清洗鱼腹，去掉黑膜')"),2);
 assert.equal(run("skillAt({name:'鸡'},'把油烧至六成热')"),0);
 assert.equal(run("skillAt({name:'鱼'},'大火烧开水')"),1);
 assert.doesNotMatch(run('tabs()'),/技巧/);
});
test('rolling picker stops on the visible dish, avoids repeats and supports sparse filters',()=>{
 const {run,click}=boot();
 click('tab','lucky');
 assert.equal(run('picker.pool.length'),603);
 assert.equal(run('picker.rolling'),true);
 const ids=new Set();
 for(let i=0;i<50;i++){
  const shown=run('picker.item.id');
  click('settle');
  assert.equal(run('picker.item.id'),shown);
  assert.equal(run('picker.rolling'),false);
  ids.add(shown);click('again');
 }
 assert.equal(ids.size,50);
 assert.equal(run("candidates(all,'','炒','番茄、鸡蛋',[]).some(d=>d.name==='西红柿炒鸡蛋')"),true);
 click('mode','fav');assert.equal(run("picker.pool.length"),0);
 run("favorites=['ff-egg']");click('mode','fav');
 assert.equal(run("picker.item.id"),'ff-egg');assert.equal(run('picker.rolling'),false);
 click('clearLimits');click('mode','quick');
 assert.equal(run("picker.pool.length>0&&picker.pool.every(d=>d.steps.length<=10)"),true);
 assert.equal(run("new Set(shuffled(all)).size"),603);
});
test('half-minute steps preserve deadline fraction, honor boundaries and do not restart implicitly',()=>{
 const {click,run,advance,calls}=boot();
 click('dish','ff-boil');click('start','prep');click('jump','7');
 assert.ok(calls.find(x=>x[0]==='buzz'));
 assert.doesNotMatch(run('cook()'),/自定义|重置|调整时间|30 秒/);
 click('minusTime');assert.equal(run('remaining()'),390);
 assert.equal(run('session.timer.end'),0);
 click('timer');advance(450);const start=run('session.timer.end');
 click('addTime');assert.equal(run('session.timer.end'),start+30000);
 click('timer');click('minusTime');advance(2000);assert.equal(run('remaining()'),390);
 click('timer');advance(361000);click('minusTime');assert.equal(run('remaining()'),29);
 advance(29000);click('addTime');assert.equal(run('remaining()'),30);
 advance(30100);assert.equal(calls.filter(x=>x[0]==='elapsed').length,2);
});
test('buying advice belongs to individual ingredients, never to cooking cards',()=>{
 const {run}=boot();
 for(const [name,pattern] of [['鸡蛋',/裂纹/],['蚝油',/蚝汁/],['大米',/碎米/],['白糖',/细砂糖/],['盐',/细粒食盐/]]){
   const note=run("(()=>{const d=all.find(d=>d.ingredients.some(x=>x.startsWith('"+name+" ')));return buyTip(d,d.ingredients.findIndex(x=>x.startsWith('"+name+" ')))})()");
   assert.match(note,pattern);
 }
 assert.equal(run("dishes.every(d=>d.buying.length===d.ingredients.length&&d.buying.every(Boolean))"),true);
 assert.equal(run("dishes.every(d=>d.hints.filter(Boolean).length<=2 && d.hints.every((t,i)=>!t||!d.hints[i+1]))"),true);
 assert.equal(run("dishes.every(d=>d.hints.filter(Boolean).every(t=>!/购买|选购|保质期|挑选|摊主|商家|买来|蛋盒/.test(t.join(''))))"),true);
 assert.equal(run("planAdvice({name:'鸡蛋',ingredients:['鸡蛋'],steps:[{text:'倒入蛋液',tip:'如何挑选鸡蛋'}]})[0]"),null);
 assert.equal(run("skillAt({name:'鱼'},'取出已腌好的鱼，倒掉腌汁')"),-1);
});
test('tomato eggs from shopping to pan, single navigation entry and no ingredient button',()=>{
 const {run,click}=boot();
 assert.doesNotMatch(run('home()'),/今天吃什么|data-action="random"/);
 assert.equal(run("(tabs().match(/今天吃什么/g)||[]).length"),1);
 click("dish","htc-2130948c0fd2");click("start","buy");click("jump","1");
 assert.match(run("cook()"),/蛋盒/);
 click("jump","11");
 assert.match(run("cook()"),/class="verb">加入<\/strong>一克<strong class="object">盐<\/strong>/);
 assert.match(run("cook()"),/motion-season/);
 click("jump","13");assert.match(run('cook()'),/motion-whisk/);
 click("jump","14");assert.match(run("cook()"),/看油面/);
 click("jump","15");
 assert.match(run('cook()'),/motion-pour/);
 assert.match(run('cook()'),/class="verb">倒入<\/strong><strong class="object">蛋液/);
 assert.doesNotMatch(run('cook()'),/选购|蛋盒|挑选|用料|<aside|data-action="ingredients"/);
 assert.equal(run("dish.hints.filter(Boolean).length"),1);
 assert.equal(run("sequence(dish).every((s,i)=>{session.i=i;return !/data-action=\x22ingredients|本菜用料/.test(cook())})"),true);
});
test('step highlighting preserves text, quantity and escaping; drawings match actions',()=>{
 const {run}=boot();
 assert.equal(run("dishes.every(d=>d.steps.every(s=>highlight(s.text,analyzeStep(d,s.text)).replace(/<[^>]+>/g,'')===safe(s.text)))"),true);
 assert.match(run("highlight('加入一克盐 <img>',analyzeStep({ingredients:[]},'加入一克盐 <img>'))"),/&lt;img&gt;/);
 for (const [t,k] of [['切成小块','chop'],['烧开水','boil'],['盖上锅盖','lid'],['翻炒均匀','fry'],['清洗小葱','rinse'],['不要加盐',''],['取出煮好的鸡蛋','lift'],['把腌好的鱼取出','lift'],['倒入糖醋汁','pour']]){
   assert.equal(run("analyzeStep({ingredients:[]},'"+t+"').scene"),k,t);
 }
 assert.equal(run("all.every(d=>{dish=d;return detail().includes('photo banner')})"),true);
});
test('every shopping card and every cooking card renders, including saved legacy routes',()=>{
 const {run}=boot();
 const report=run(`(()=>{
   const drawings=new Set();
   let motions=0,preps=0,timers=0,legacy=0;
   for(const d of dishes){
     dish=d;
     const cards=sequence(d);
     for(let i=0;i<cards.length;i++){
       const s=cards[i];
       session={id:d.id,i,timer:null};
       const html=cook();
       const fail=reason=>{throw new Error(d.id+' / '+i+' '+s.text+' / '+reason)};
       if(/data-action="ingredients"|本菜用料/.test(html))fail('unexpected ingredients button');
       if(s.buy){
         if(!html.includes('buyphoto')||html.includes('motion-')||html.includes('role="timer"'))fail('shopping layout');
         if(!d.merge)preps++;
         continue;
       }
       const a=analyzeStep(d,s.text,s);
       if(!a.verb||!html.includes('class="verb"'))fail('missing action or state');
       if(!a.scene||!html.includes('motion-'+a.scene+'"')&&!html.includes('motion-'+a.scene+' compact"'))fail('missing scene');
       if(/undefined|NaN/.test(html)||html.split('class="motion motion-').length!==2)fail('drawing');
       if(html.includes('role="timer"')!==!!s.seconds||html.includes(' compact"')!==!!s.seconds)fail('timer');
       if(/备料建议|挑选|蛋盒|去菜市场|保质期|购买|选购/.test(html))fail('shopping content');
       if(highlight(s.text,a).replace(/<[^>]+>/g,'')!==safe(s.text))fail('text changed');
       if(d.merge)legacy++;
       else{drawings.add(a.scene);motions++;if(s.seconds)timers++;}
     }
   }
   return [preps,motions,timers,drawings.size,legacy].join('/');
 })()`);
 assert.equal(report,'4715/9965/1244/50/815');
});
test('negations, finished tasks, saved countdowns and less common operations',()=>{
 const {run}=boot();
 for(const [name,text,k] of [
   ['清蒸生蚝','蒸 3 分钟','steam'],['柠檬水','称 40','weigh'],['小炒脆笋','五花肉片','add'],
   ['西红柿炒鸡蛋','打入碗中','crack'],['尖椒炒牛肉','腌制时放入的姜片','prep'],
   ['糖醋排骨','切勿采用中火','inspect'],['卤菜','切勿向热糖液','inspect'],
   ['酒酿醪糟','不可剧烈摇晃','inspect'],['长岛冰茶','伏特加','pour'],
   ['山西炒西红柿酱','不要一次加入','inspect']
 ]){
   assert.equal(run(`(()=>{const d=all.find(x=>x.name==='${name}');const s=d.steps.find(x=>x.text.includes('${text}'));return analyzeStep(d,s.text,s).scene})()`),k,name+' '+text);
 }
 for(const [text,scene] of [['加清水浸泡约 1 小时','soak'],['盖好冷藏腌制约 20 分钟。','marinate'],['加入土豆，盖上锅盖中火煮 15 分钟','boil'],['加入盐后继续翻炒 30 秒','fry']]){
   assert.equal(run("analyzeStep({ingredients:[]},'"+text+"',{seconds:30}).scene"),scene);
 }
 assert.equal(run("['不要加盐','切勿向热糖液加水','无需额外倒油','不必继续翻炒'].every(t=>!analyzeStep({ingredients:[]},t).scene)"),true);
 assert.equal(run(`(()=>{const d=all.find(x=>x.name==='糖醋排骨');const i=sequence(d).findIndex(s=>s.text.includes('切勿采用中火'));
   session={id:d.id,i,timer:{left:1200,end:0}};restore({dishes});return i>=0&&session.i===i&&!session.timer})()`),true);
});

test('local day rotates 27 covers, persists swaps, refreshes after resume',()=>{
 const {run,click,advance}=boot();
 run('draw()');
 const first=run('todayPick().id');
 click('hero');
 const second=run('todayPick().id');
 assert.notEqual(first,second);
 run('restore({dishes})');
 assert.equal(run('todayPick().id'),second);
 const cycle=new Set();
 for(let n=0;n<27;n++){
   run('window.onKitchenResume()');
   assert.equal(run('shownDay===localDay()'),true);
   cycle.add(run('todayPick().id'));
   advance(86400000);
 }
 assert.equal(cycle.size,27);
 assert.equal(run('todayPick().id'),second);
});
test('local views are ordered, bounded and exclude recently seen cards and the cover',()=>{
 const {run,click}=boot();
 const cards=()=>run('homeCards(todayPick()).map(d=>d.id).join(",")');
 const before=cards();
 const [a,b]=before.split(',');
 click('dish',a);click('back');click('dish',b);click('back');
 const after=cards();
 assert.equal(run('viewed.join(",")'),[b,a].join(','));
 assert.equal(new Set(after.split(',')).size,8);
 assert.equal(run('homeCards(todayPick()).every(d=>!viewed.includes(d.id)&&d!==todayPick())'),true);
 click('dish',a);click('back');
 assert.equal(run('viewed.join(",")'),[a,b].join(','));
 run('restore({dishes})');
 assert.equal(run('viewed.join(",")'),[a,b].join(','));
 assert.equal(cards(),cards());
 run('all.slice(0,40).forEach(recordView)');
 assert.equal(run('viewed.length'),24);
 assert.equal(run('homeCards(todayPick()).length'),8);
});
test('finish clears only this dish and its active legacy variant, retaining the basket',()=>{
 const {run,click}=boot();
 click('dish','ff-boil');click('basket','ff-boil');click('tick','ff-boil:0');click('tick','ff-egg:0');
 click('start','prep');click('back');
 assert.equal(run('checked["ff-boil:0"]'),true);
 click('start','resume');run('jump(sequence(dish).length)');
 assert.equal(run('page'), 'done');
 assert.equal(run("JSON.stringify(read('checked',{}))"),'{"ff-egg:0":true}');
 assert.equal(run('basket.join()'),'ff-boil');
 run("dish=dishes.find(d=>d.merge);session={id:dish.id,i:0};checked[dish.id+':0']=checked[dish.merge+':2']=true;finish()");
 assert.equal(run('Object.keys(checked).join()'),'ff-egg:0');
});
test('method sheet, timer labels, compact picker cards and no retail search',()=>{
 const {run,click}=boot();
 click('catalog');
 assert.equal(run('page'), 'home');
 assert.equal(run('overlay.innerHTML.match(/class="cat"/g).length'),12);
 click('method','炒');
 assert.equal(run('method'), '炒');
 assert.doesNotMatch(run('mine()+about()+results()'),/商品索引|data-action="ref"/);
 click('tab','lucky');
 assert.match(run('lucky()'),/制作简单/);
 assert.doesNotMatch(run('lucky()'),/道可选|所有做法|少步骤/);
 run('window.devicePixelRatio=3');
 assert.equal(run("all.every(d=>{picker.item=d;return luckyCard().includes('photo rollpic')&&!luckyCard().includes('--dish:')})"),true);
 click('dish','ff-boil');click('start','prep');click('jump','7');
 assert.match(run('cook()'),/minusTime.+<svg.+加快半分钟.+addTime.+<svg.+再给半分钟/);
});

test('braising oil advice appears only on the relevant recipes and action',()=>{
 const {run}=boot();
 assert.equal(run("all.filter(d=>d.ingredients.some(i=>i.startsWith('卤油'))).length"),9);
 assert.equal(run("all.filter(d=>d.ingredients.some(i=>i.startsWith('卤油'))).every(d=>{const i=d.ingredients.findIndex(x=>x.startsWith('卤油'));return d.notes.includes('卤油是')&&d.buying[i].includes('调味油')&&d.hints.filter(t=>t&&t[0]==='卤油是什么').length===1&&d.steps[d.hints.findIndex(t=>t&&t[0]==='卤油是什么')].text==='加入100克卤油。'})"),true);
 assert.equal(run("skillAt({name:'卤鸡腿'},'滤去卤油。')"),-1);
 assert.equal(run("skillAt({name:'卤鸡腿'},'加入卤料。')"),-1);
});
