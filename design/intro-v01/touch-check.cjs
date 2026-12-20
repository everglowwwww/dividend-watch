const {chromium,webkit,devices}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path')
const url=process.argv[2] || 'http://127.0.0.1:8796/'
const out=path.resolve(__dirname,'../../output/候选/Showcase-v01',new URL(url).hostname)
fs.mkdirSync(out,{recursive:true})
async function run(engine,device,tag){
 const browser=await engine.launch(engine===chromium?{channel:'chrome',args:['--mute-audio']}:{})
 const mobile=!!device
 const page=await browser.newPage({...devices[device],viewport:device?devices[device].viewport:{width:1440,height:900},deviceScaleFactor:mobile?2:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())})
 page.setDefaultTimeout(25000)
 const $=s=>page.locator(s)
 const press=s=>mobile?$(s).tap():$(s).click()
 const shot=name=>page.screenshot({path:path.join(out,tag+'-'+name+'.png'),scale:'css'})
 const nav=async id=>{
   if(mobile)await press('#menu')
   await press('nav [href="#'+id+'"]')
   await page.waitForFunction(id=>Math.abs(document.getElementById(id).getBoundingClientRect().top-document.querySelector('.top').offsetHeight)<3,id)
 }
 const playing=()=>page.waitForFunction(()=>{const v=document.querySelector('video');return v.videoWidth>0 && !v.paused && v.currentTime>0.5})
 try{
   await page.goto(url,{waitUntil:'domcontentloaded'})
   await $('.emblem img').evaluate(i=>i.decode())
   assert.equal(await page.evaluate(()=>scrollY),0)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await shot('hero')
   await nav('try')
   await press('[data-value="000922"]')
   await page.waitForTimeout(500)
   assert.equal(await $('#rank').textContent(),'56.85')
   await page.waitForFunction(()=>{const rect=s=>document.querySelector(s).getBoundingClientRect()
    const g=rect('#gauge'),dot=rect('#needle circle')
    return Math.abs(Math.hypot(dot.x+dot.width/2-g.x-g.width/2,dot.y+dot.height/2-g.y-g.height/2)*500/g.width-227)<.15})
   await shot('gauge')
   await press('[data-value="gap"]')
   await press('[data-value="1"]')
   assert.equal(await $('#rank').textContent(),'12.35')
   await nav('explore')
   await press('.steps button:nth-child(4)')
   await $('#frame').evaluate(i=>i.decode())
   await shot('gallery')
   await press('.picture')
   await press('#lightbox .next')
   assert.equal(await $('#lightbox .count').textContent(),'05 / 06')
   await press('#close')
   await nav('film')
   await playing()
   await shot('film')
   console.log(tag,'film',await $('#movie').evaluate(v=>v.currentSrc))
   await press('[data-film=walkthrough]')
   await playing()
   await page.waitForFunction(()=>document.querySelector('#line').textContent.length>0)
   await shot('demo')
   await press('#cc')
   assert(await $('#line').isHidden())
   await press('#cc')
   await nav('faq')
   await page.waitForFunction(()=>document.querySelector('#movie').paused)
   await press('details:nth-child(3) summary')
   assert(await $('details:nth-child(3) p').isVisible())
   // Wait for the browser to settle after expanding a native details element.
   await page.evaluate(()=>new Promise(resolve=>{
     let y=scrollY, frames=0
     function settle(){
       frames=scrollY===y?frames+1:0
       y=scrollY
       if(frames>=8)resolve()
       else requestAnimationFrame(settle)
     }
     settle()
   }))
   await shot('faq')
   await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
   await page.waitForFunction(()=>Math.abs(document.querySelector('.end').getBoundingClientRect().bottom-innerHeight)<3,null,{timeout:3000})
   await $('.end img').evaluate(i=>i.decode())
   await shot('end')
   assert(await page.evaluate(()=>Math.abs(document.querySelector('.end').getBoundingClientRect().bottom-innerHeight)<3))
   assert.equal(await $('.end a').getAttribute('href'),'https://rapid-kernel-5n7v.here.now/')
   await press('.brand')
   await page.waitForFunction(()=>scrollY<1)
   assert.deepEqual(errors,[])
   console.log(tag,'passed')
 }catch(e){
   await shot('issue')
   console.error(tag,errors,await page.evaluate(()=>[scrollY,innerHeight,document.documentElement.scrollHeight,document.querySelector('.end').getBoundingClientRect().bottom]),await $('#movie').evaluate(v=>[v.currentSrc,v.readyState,v.currentTime,v.error?.message]),e.message.slice(0,530))
   process.exitCode=1
 }finally{await browser.close()}
}
;(async()=>{
 await run(webkit,'iPhone 13','iphone')
 await run(chromium,'Pixel 7','android')
 await run(webkit,null,'desktop-webkit')
})().catch(e=>{console.error(e);process.exitCode=1})
