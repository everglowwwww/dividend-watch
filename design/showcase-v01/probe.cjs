const {open,chromium,wait}=require('./site.cjs')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await open(b)
 console.log(await p.locator('#cards').innerText())
 await p.click('#help');await p.locator('.threshold-card').first().waitFor()
 for(const n of ['#gradeStandard','#thresholdPeriod','#valuationThresholds','#back','.top'])console.log(n,await p.locator(n).boundingBox())
 await p.click('#back');await p.locator('#cards').waitFor(); await p.click('button[data-y="1"]');console.log(await p.locator('#cards').innerText())
 await p.click('button[data-y="10"]');await p.click('[data-code="000922"]');await p.click('#pointRanks');console.log(await p.locator('#detail').innerText())
 const m=await open(b,true);await m.tap('#updates');console.log(await m.locator('#detail').innerText())
}finally{await b.close()}
})()
