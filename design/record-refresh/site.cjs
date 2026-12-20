const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const url='https://rapid-kernel-5n7v.here.now/?code=H30269#H30269'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function open(b,mobile=false){
 const page=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,locale:'zh-CN',timezoneId:'Asia/Shanghai'})
 page.setDefaultTimeout(12000)
 if(process.env.ARCHIVE){
  const snap=require('../inputs/dashboard/snapshot.json')
  await page.clock.setFixedTime(new Date(snap.checked))
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),name=url.pathname.slice(1)||'index.html'
   if(url.host!=='rapid-kernel-5n7v.here.now'||!['snapshot.json','index.html','guide.html','style.css','app.js','stats.js','guide.js','decision.js','echarts.min.js','mark.svg'].includes(name))return r.abort()
   return r.fulfill({path:require('node:path').resolve(__dirname,'../inputs/dashboard',name)})
  })
 }
 await page.goto(url)
 await page.locator('#cards').waitFor()
 await wait(950)
 const t=await page.locator('body').innerText()
 for(const n of ['2026-12-18','5.02','14.29%','50.43%','可考虑分批买入'])assert(t.includes(n),n+' missing')
 return page
}
module.exports={open,chromium,wait}
