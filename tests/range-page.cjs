const assert=require('node:assert/strict'),stats=require('../web/stats.js'),model=require('../web/decision.js');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
(async()=>{
 const base=process.env.TEST_URL||'http://127.0.0.1:8794';
 const snap=await(await fetch(base+'/snapshot.json?t='+Date.now())).json();
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const width of [320,390,1360]){
   const p=await b.newPage({viewport:{width,height:1000},isMobile:width<600,hasTouch:width<600});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base);await p.waitForSelector('.metric');
   async function check(code,range){
    const v=model.assess(snap,code,false,Date.now(),range);
    assert.equal(await p.locator('#pointRank').innerText(),v.p[1].toFixed(2)+'%');
    assert.equal(await p.locator('#verdict').innerText(),v.title);
    assert.equal(await p.locator('#valuationPeriod').innerText(),v.label+'估值');
    assert.deepEqual(await p.locator('.position b').allTextContents(),[5,3,4,2].map(k=>v.p[k].toFixed(2)+'%'));
    assert.equal(await p.locator('#date').innerText(),v.r[0].replace(/(....)(..)(..)/,'$1-$2-$3')+' 收盘');
    assert.match(await p.locator('#analysisScope').innerText(),new RegExp(v.rows.length+'个交易日'));
    assert.equal(await p.locator('#ranges .active').count(),1);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    return v;
   }
   for(const code of ['H30269','000922']){
    await p.locator('[data-code="'+code+'"]').click();
    for(const years of [1,3,5,10,0]){
     await p.locator('#ranges [data-y="'+years+'"]').click();
     await check(code,{years});
    }
   }
   await p.locator('#ranges [data-y="-1"]').click();
   await p.locator('#from').fill('2019-01-01');await p.locator('#until').fill('2020-12-31');
   await p.locator('#detail form button').click();
   const custom={years:-1,start:'20190101',end:'20201231'};
   const v=await check('000922',custom);
   assert(v.historical);assert.match(await p.locator('#notice').innerText(),/历史回看/);
   await p.locator('#pointRanks').click();
   assert.equal(await p.locator('.points .selected-period td').first().innerText(),model.assess(snap,'H30269',false,Date.now(),custom).p[1].toFixed(2)+'%');
   assert.equal(await p.locator('.points tbody tr').count(),6);
   await p.locator('#dismiss').click();
   await p.reload();await p.waitForSelector('.metric');await check('000922',custom);
   await p.locator('#help').click();await p.waitForSelector('.threshold-card');
   assert.match(await p.locator('#guideRange').innerText(),/2020-12-31.*历史回看/);
   await p.locator('#back').click();await p.waitForSelector('.metric');await check('000922',custom);
   await p.locator('#ranges [data-y="1"]').click();await check('000922',{years:1});
   assert.deepEqual(errors,[]);await p.close();console.log('Full-range synchronization and historical navigation passed',width);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
