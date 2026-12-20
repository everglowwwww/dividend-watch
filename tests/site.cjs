const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
(async()=>{
 const base=process.env.TEST_URL||'http://127.0.0.1:8794';
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const width of (process.env.TEST_WIDTHS||'320,390,1360').split(',').map(Number)){
   const p=await browser.newPage({viewport:{width,height:900},isMobile:width<600,hasTouch:width<600});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base,{timeout:30000});
   try{await p.waitForSelector('.card',{timeout:20000})}catch(e){
    throw new Error(`Dashboard did not load at ${width}px, URL ${p.url()}, errors ${errors.join(' / ')}, notice ${await p.locator('#notice').textContent()}`);
   }
   assert.equal(await p.locator('.metric').count(),4);
   assert.equal(await p.locator('.entry-range').count(),4);
   assert.equal(await p.locator('.entry-distance').count(),4);
   assert.match(await p.locator('.entry-range').nth(1).innerText(),/^低估区间 ≥ [\d,.]+%$/);
   assert.match(await p.locator('.entry-distance').nth(1).innerText(),/^(距门槛 ↑ .*个百分点|已在(严重)?低估区)$/);
   assert.match(await p.locator('.entry-range').nth(3).innerText(),/^低估区间 < [\d,.]+倍$/);
   assert.match(await p.locator('.entry-distance').nth(3).innerText(),/^(距门槛 ↓ .*倍|已在(严重)?低估区|当前在边界)/);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   const thresholds=await p.locator('.entry-range').allTextContents();
   const old=await p.locator('#close').innerText();
   await p.locator('[data-code="000922"]').click();
   assert.notEqual(await p.locator('#close').innerText(),old);
   assert.notDeepEqual(await p.locator('.entry-range').allTextContents(),thresholds);
   await p.locator('#updates').click();
   assert.match(await p.locator('#detail').innerText(),/云端/);
   await p.locator('#dismiss').click();
   await p.locator('#chooseLines').click();assert(await p.locator('#lines').isVisible());
   await p.locator('#help').click();await p.waitForSelector('#asof');
   await p.waitForFunction(()=>/^\d{4}-\d{2}-\d{2} 收盘$/.test(document.querySelector('#asof').textContent));
   assert.equal(await p.locator('#priceCompare tbody tr').count(),5);
   assert.equal(await p.locator('#gradeStandard tbody tr').count(),5);
   assert.equal(await p.locator('.threshold-card').count(),4);
   assert.equal(await p.locator('.threshold-card tbody tr').count(),20);
   assert.equal(await p.locator('.current-band').count(),4);
   assert.match(await p.locator('#whyGrade').innerText(),/中证红利/);
   const before=await p.locator('#valuationThresholds').innerText();
   await p.locator('#which').selectOption('H30269');
   assert.notEqual(await p.locator('#valuationThresholds').innerText(),before);
   assert.match(await p.locator('#whyGrade').innerText(),/红利低波/);
   assert.match(await p.locator('#fivePercent').innerText(),/假设股息率恰好是 5%/);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   assert.deepEqual(errors,[]);
   console.log('Passed dashboard, index switching, history chart, cloud status and guide',width);
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
