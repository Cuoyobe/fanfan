// No network and no third-party test packages. Run node --test tests/kitchen.test.cjs.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const base=path.resolve(__dirname,'..');
const js=name=>fs.readFileSync(path.join(base,'app/src/main/assets',name+'.js'),'utf8');
const data=name=>JSON.parse(fs.readFileSync(path.join(base,'data',name+'.json'),'utf8'));
const dishes=['fanfan','htc','hoc'].flatMap(data);
function boot(){
 let now=1700000000000;
 const calls=[], events={}, storage=new Map(), node={innerHTML:'',classList:{add(){},remove(){}},dataset:{},querySelector(){return null;}};
 const host={version:()=>'1.0.0',keepAwake(){},startTimer:(...args)=>calls.push(['start',...args]),
  stopTimer:()=>calls.push(['stop']),elapsed:until=>calls.push(['elapsed',until]),
  celebrate:()=>calls.push(['finish']),checkUpdate:()=>calls.push(['update'])};
 const ctx=vm.createContext({window:{Kitchen:host,scrollTo(){},scrollY:0},
   document:{body:{...node,appendChild(){}},createElement:()=>({style:{},appendChild(){}}),getElementById:()=>node,addEventListener:(name,cb)=>events[name]=cb},
   setTimeout(){},clearTimeout(){},Date:{now:()=>now},console,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},dishes});
 const run=code=>vm.runInContext(code,ctx);
 run(js('icons')+'\n'+js('kitchen')+'\n'+js('app').replace(/\nload\(\);\s*$/,'')+
  '\nall=dishes.map(prepare);all.forEach(d=>byId[d.id]=d);');
 const click=(action,arg)=>events.click({target:{closest:()=>({dataset:{action,arg}})}});
 return {run,calls,click,advance:n=>{now+=n;run('tick()');}};
}
test('full offline catalogue, names, ingredient aliases, techniques and sources',()=>{
 const {run}=boot();
 assert.equal(run('all.length'),664);
 assert.equal(run("search(all,'番茄炒蛋')[0].name"),'西红柿炒鸡蛋');
 assert.equal(run("search(all,'鸡蛋 葱','炒').some(d=>d.id==='ff-egg')"),true);
 assert.equal(run("search(all,'清蒸鲈鱼')[0].method"),'蒸');
 assert.equal(run("search(all,'去腥').some(d=>d.name==='清蒸鲈鱼')"),true);
 assert.equal(run("search(all,'','','hoc').length"),288);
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
 click('timer');assert.equal(run('remaining()'),420);click('reset');
 click('jump','10');click('advance');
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
