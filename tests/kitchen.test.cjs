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
 const host={version:()=>'1.0.0',keepAwake(){},startTimer:(...args)=>calls.push(['start',...args]),
  stopTimer:()=>calls.push(['stop']),elapsed:until=>calls.push(['elapsed',until]),
  celebrate:()=>calls.push(['finish']),checkUpdate:()=>calls.push(['update']),stepFeedback:()=>calls.push(['buzz'])};
 const ctx=vm.createContext({window:{crypto:require('node:crypto').webcrypto,Kitchen:host,scrollTo(){},scrollY:0},
   document:{body:{...node,appendChild(){}},createElement:()=>({style:{},appendChild(){}}),getElementById:()=>node,addEventListener:(name,cb)=>events[name]=cb},
   setTimeout(){},clearTimeout(){},Date:{now:()=>now},console,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},dishes});
 const run=code=>vm.runInContext(code,ctx);
 run(js('icons')+'\n'+js('kitchen')+'\n'+js('planner')+'\n'+js('app').replace(/\nload\(\);\s*$/,'')+
  '\nrestore({dishes,reference:[]});');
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
 assert.equal(run('names.every(n=>all.some(d=>d.name===n))'),true);
 assert.match(run("buyTip('鸡蛋 2 个')"),/裂纹/);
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
 run("const old=dishes.find(d=>d.name==='酸辣土豆丝'&&d.merge);favorites=[old.id,old.merge];historyIds=basket=[old.id];session={id:old.id,i:4,timer:null};restore({dishes,reference:[]});begin('resume')");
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
