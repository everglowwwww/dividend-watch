// Run from check.cjs. Measure the rendered pointer, not the declared transform.
const assert=require('node:assert/strict')
const path=require('node:path')
module.exports=async function checkInteractions(browser,url,out){
 const page=await browser.newPage({viewport:{width:818,height:1195},deviceScaleFactor:2})
 page.setDefaultTimeout(6000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const click=s=>page.locator(s).click()
 const choose=v=>click('[data-value="'+v+'"]')
 const resize=(width,height)=>page.setViewportSize({width,height})
 await page.goto(url)
 await page.evaluate(()=>{
   const $=s=>document.querySelector(s)
   const bounds=s=>$(s).getBoundingClientRect()
   const results=window.gaugeQA={errors:[],frames:0}
   results.measure=settled=>{
     const face=bounds('#gauge'), dot=bounds('#needle circle')
     const x=(dot.x+dot.width/2-face.x-face.width/2)*500/face.width
     const y=(dot.y+dot.height/2-face.y-face.height/2)*500/face.height
     const radius=Math.hypot(x,y)
     const percent=50+Math.atan2(x,-y)*180/Math.PI*100/244
     const value=Number($('#rank').textContent)
     const warm=document.querySelectorAll('#ticks .warm').length-1
     const error=(reason)=>{throw Error(JSON.stringify({reason,x,y,radius,percent,value,warm,width:innerWidth}))}
     if(!Number.isFinite(percent)||Math.abs(radius-227)>.08)error('off arc')
     if(percent<-.01 || percent>100.01 || percent<warm-.01 || percent>warm+1.01)error('tick drift')
     if(settled && Math.abs(percent-value)>.005)error('rank mismatch')
     results.frames++
     return percent
   }
   function monitor(){
     try{results.measure(false)}catch(e){results.errors.push(e.message);return}
     requestAnimationFrame(monitor)
   }
   monitor()
   $('#try').scrollIntoView({behavior:'instant'})
 })
 const settled=async()=>{
   await page.waitForFunction(()=>Math.abs(gaugeQA.measure(false)-Number(document.querySelector('#rank').textContent))<.004)
   await page.evaluate(()=>gaugeQA.measure(true))
 }
 await choose('000922')
 await settled()
 assert.equal(await page.locator('#rank').textContent(),'56.85')
 await page.locator('#try').screenshot({path:path.join(out,'gauge-818.png')})
 // Interrupt live animations, cross the responsive breakpoint and pause mid-sweep.
 await choose('5')
 await page.waitForFunction(()=>gaugeQA.measure(false)>60)
 await resize(390,844)
 await choose('gap')
 await choose('H30269')
 await choose('1')
 await resize(1280,720)
 await click('#motion')
 await page.evaluate(()=>gaugeQA.measure(true))
 assert.equal(await page.locator('#rank').textContent(),'0.82')
 await click('#motion')
 await choose('000922')
 await choose('dy')
 await choose('5')
 await settled()
 assert.equal(await page.locator('#rank').textContent(),'87.95')
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.waitForSelector('html.still')
 // Exercise every combination on both sides of each CSS breakpoint.
 const widths=[320,360,370,371,375,390,412,430,600,768,780,781,800,818,900,901,960,1024,1120,1121,1280,1440,1920]
 for(const width of widths){
   await resize(width,width===818?1195:844)
   await page.evaluate(()=>{
     const get=s=>document.querySelector(s)
     const bounds=s=>get(s).getBoundingClientRect()
     const select=v=>get('[data-value="'+v+'"]').click()
     const y=s=>bounds(s).top+scrollY
     const control=y('.choice'), dial=y('#gauge')
     for(const code of ['H30269','000922']){
       select(code)
       for(const metric of ['dy','gap']){
         select(metric)
         for(const years of [1,3,5,10]){
           select(years)
           gaugeQA.measure(true)
           if(Math.abs(control-y('.choice'))>1 || Math.abs(dial-y('#gauge'))>1)
             throw Error('Layout shifted at '+[innerWidth,code,metric,years])
           if(bounds('.choice:last-child button:last-child').right>bounds('.copy').right+1 ||
              bounds('#needle circle').width<=0 || bounds('#grade').bottom>=bounds('.face img').top)
             throw Error('Control or readout overflow at '+[innerWidth,code,metric,years])
         }
       }
     }
   })
 }
 const report=await page.evaluate(()=>({frames:gaugeQA.frames,errors:gaugeQA.errors}))
 assert.deepEqual(report.errors,[])
 console.log('Gauge geometry passed',widths.length*16,'combinations plus motion and resize,',report.frames,'measurements')
 await resize(390,844)
 await click('.brand')
 await click('#menu')
 assert(await page.locator('#nav a').first().evaluate(el=>el===document.activeElement))
 await page.keyboard.press('Escape')
 assert.equal(await page.getAttribute('#menu','aria-expanded'),'false')
 await click('#menu')
 await resize(818,1195)
 await page.waitForFunction(()=>document.querySelector('#menu').getAttribute('aria-expanded')==='false')
 assert.equal(await page.getAttribute('#menu','aria-expanded'),'false')
 for(const width of [818,390]){
   await resize(width,width===818?1195:844)
   for(const id of ['try','explore','film','faq']){
     if(width===390) await click('#menu')
     await click('nav [href="#'+id+'"]')
     await page.waitForFunction(id=>document.querySelector('nav a[aria-current]')?.hash==='#'+id,id)
     assert(await page.evaluate(id=>Math.abs(document.getElementById(id).getBoundingClientRect().top-document.querySelector('.top').getBoundingClientRect().bottom)<2,id))
   }
 }
 for(const q of await page.locator('details').all()){
   await q.locator('summary').click()
   assert(await q.locator('p').isVisible())
   await q.locator('summary').click()
   assert(!await q.locator('p').isVisible())
 }
 await resize(1280,800)
 await click('.down')
 await page.waitForURL(u=>u.hash==='#explore')
 await page.goBack()
 await page.waitForURL(u=>u.hash==='#faq')
 await page.goForward()
 await page.waitForURL(u=>u.hash==='#explore')
 await click('.steps button:nth-child(6)')
 await page.keyboard.press('ArrowRight')
 assert(await page.locator('.steps button:first-child').evaluate(el=>el===document.activeElement && el.getAttribute('aria-pressed')==='true'))
 await click('.picture')
 for(let i=0;i<6;i++){
   await click('#lightbox .next')
   await page.locator('#large').evaluate(img=>img.decode())
   assert.equal(await page.locator('#large').getAttribute('src'),await page.locator('#frame').getAttribute('src'))
 }
 await click('#lightbox .previous')
 await click('#close')
 assert(!await page.isVisible('#lightbox'))
 assert(await page.locator('.picture').evaluate(el=>el===document.activeElement))
 await click('#watch')
 await page.waitForFunction(()=>!document.querySelector('#movie').paused)
 for (const type of ['walkthrough','film','walkthrough','film']){
   await click('[data-film="'+type+'"]')
   await page.waitForFunction(()=>document.querySelector('video').currentTime>0)
   assert.equal(await page.locator('video').count(),1)
   assert.equal(await page.isVisible('#sound'),type==='film')
   assert.equal(await page.isVisible('#cc'),type==='walkthrough')
 }
 await click('#sound')
 await page.waitForFunction(()=>document.querySelector('#sound').textContent==='静音')
 await click('#sound')
 await page.waitForFunction(()=>document.querySelector('#sound').textContent==='开启声音')
 await click('.brand')
 await page.waitForFunction(()=>document.querySelector('#movie').paused && window.scrollY===0)
 assert.deepEqual(errors,[])
 await page.close()
 console.log('Menu, navigation, FAQ, gallery, video switches and sound controls passed')
}
