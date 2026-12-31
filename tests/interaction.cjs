// Optional browser regression test. Pack assets first and provide playwright-core.
const {chromium}=require('playwright-core'),path=require('node:path');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true});
try {
 const page=await browser.newPage({viewport:{width:390,height:780}});
 page.on('pageerror',e=>{throw e});
 page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,160));});
 await page.route('**/*',route=>{const file=path.basename(new URL(route.request().url()).pathname);if(!/^[\w.-]+\.(webp|js|csv|ttf|woff2|html|json|css|svg|otf|png)$/.test(file))return route.abort();return route.fulfill({path:path.join(__dirname,'../app/src/main/assets',file)});});
 await page.goto('http://localhost/index.html');
 await page.waitForSelector('.hero',{timeout:8000});
 await page.evaluate(()=>document.fonts.ready);
 const showTimer=()=>page.evaluate(()=>{
   dish=byId['ff-boil'];
   session={id:dish.id,i:7,timer:null};
   page='cook';draw();
 });
 const checked=async(fn)=>{const good=await page.evaluate(fn);if(!good)throw Error('Failed '+fn)};
 await page.click('[data-action=catalog]');
 await checked(()=>document.querySelectorAll('.cat').length===12&&[...document.querySelectorAll('.cat')].every(c=>c.clientWidth>=c.scrollWidth));
 await page.click('.cat');
 await checked(()=>document.querySelectorAll('.row').length>0&&!document.querySelector('.sheet'));
 await page.click('[data-action=back]');
 await page.click('[data-arg=lucky]');await page.click('.stop');
 for(const [width,height,dpr] of [[320,568,3.5],[384,700,1.25],[412,852,3],[400,889,3.15],[540,780,2]]){
  await page.setViewportSize({width,height});
  await page.evaluate(dpr=>{Object.defineProperty(window,'devicePixelRatio',{value:dpr,configurable:true});picker.item=all.find(d=>d.name==='水煮牛肉');page='lucky';draw()},dpr);
  await checked(()=>document.querySelector('.rollpic').offsetWidth>=innerWidth*.70&&document.querySelector('.rollpic').offsetHeight>innerWidth*.40);
  await showTimer();
  await page.evaluate(()=>{window.card=document.querySelector('.stepcard');window.hold=document.querySelector('[data-action=advance]');window.top0=hold.getBoundingClientRect().top;nextAllowed=0;});
  const stable=async()=>checked(()=>document.querySelector('[data-action=advance]')===hold&&hold.getBoundingClientRect().top===top0&&document.elementFromPoint(hold.getBoundingClientRect().left+38,top0+24).closest('button')===hold&&getComputedStyle(hold).opacity==='1'&&hold.getBoundingClientRect().bottom<=innerHeight);
  await stable();
  await page.click('.more');
  await stable();
  await checked(()=>card===document.querySelector('.stepcard')&&document.querySelector('#clock').innerText==='07:30');
  await page.click('.less');
  await stable();
  await checked(()=>document.querySelector('#clock').innerText==='07:00');
  await page.click('[data-action=advance]');
  for(const delay of [0,60,90,220]){await page.waitForTimeout(delay);await stable()}
  await page.click('.previous');await stable();
  await page.waitForTimeout(350);
  await checked(()=>session.i===7&&document.querySelectorAll('#clock').length===1);
  await page.evaluate(()=>jump(sequence(dish).length-1));await stable();
  await checked(()=>hold.innerText.includes('开饭')&&!hold.innerText.includes('下一步'));
  await page.evaluate(()=>jump(0));await stable();
  await checked(()=>document.querySelector('.previous').disabled&&hold.innerText.includes('下一步'));
  console.log('stable',width,height,await page.evaluate(()=>top0));
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
