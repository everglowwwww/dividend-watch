const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict')
const url=process.argv[2]||pathToFileURL(path.resolve(__dirname,'../../showcase/index.html')).href
const out=path.resolve(__dirname,'../../output/候选/Showcase-v01')
fs.mkdirSync(out,{recursive:true})
const errors=[]
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 await require("./interactions.cjs")(browser,url,out)
 const page=await browser.newPage({reducedMotion:'reduce',hasTouch:true})
 page.setDefaultTimeout(5500)
 page.on('pageerror',error=>errors.push(error.message))
 page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())})
 const click=s=>page.locator(s).first().click()
 const text=s=>page.locator(s).first().textContent()
 const shot=name=>page.screenshot({path:path.join(out,name+'.png')})
 await page.goto(url)
 assert.equal(await text('h1'),'红利指数观察')
 assert.deepEqual(await page.locator('main section[id]').evaluateAll(nodes=>nodes.map(el=>el.id)),['overview','explore','try','film','faq'])
 await page.evaluate(()=>Promise.all(Array.from(document.images).filter(i=>i.src).map(i=>{i.loading="eager";return i.decode()})))

 for(const [width,height] of [[320,568],[781,380],[818,1195],[375,667],[390,844],[430,932],[768,1024],[800,980],[1024,768],[1280,720],[1440,900],[1920,1080]]){
   await page.setViewportSize({width,height})
   await page.evaluate(()=>scrollTo(0,0))
   const overflows=await page.evaluate(()=>{
     const bad=[...document.querySelectorAll('.bar a, .bar button, .choice button,.intro,.bezel, .picture, .versions, .end .pill, .answers, .player')].filter(el=>{
       const r=el.getBoundingClientRect()
       return r.x<-.5 || r.right>innerWidth+.5
     }).map(el=>el.className||el.id)
     if(document.documentElement.scrollWidth>innerWidth) bad.push('page')
     return bad
   })
   assert.deepEqual(overflows,[],width+' horizontal overflow '+overflows)
   const name=width===390?'mobile':width===1440?'desktop':null
   if(name) {
     await shot(name)
     await page.screenshot({path:path.join(out,name+'-full.png'),fullPage:true})
     await click('.actions .pill')
     assert.equal(new URL(page.url()).hash,'#explore')
     await shot(name+'-tour')
     await page.locator('#try').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
     await shot(name+'-try')
     await page.evaluate(()=>scrollTo(0,document.body.scrollHeight))
     await shot(name+'-end')
   }
   await page.evaluate(()=>scrollTo(0,document.body.scrollHeight))
   assert(await page.evaluate(()=>Math.abs(document.querySelector('.end').getBoundingClientRect().bottom-innerHeight)<2))
   console.log(width,'edges OK')
 }
 await page.setViewportSize({width:390,height:844})
 await page.evaluate(()=>scrollTo(0,0))
 await click('#menu')
 await click('#nav a[href="#try"]')
 assert.equal(await page.getAttribute('#menu','aria-expanded'),'false')
 assert.equal(await text('#rank'),'50.43')
 for(const code of ['H30269','000922']){
   await click('[data-value="'+code+'"]')
   for(const metric of ['dy','gap']){
     await click('[data-value="'+metric+'"]')
     for(const years of [1,3,5,10]){
       await click('[data-value="'+years+'"]')
       const expected=await page.evaluate(({code,years,metric})=>examples[code].windows[years][metric],{code,years,metric})
       assert.equal(await text('#rank'),expected.rank.toFixed(2))
       assert.equal(await text('#grade'),expected.grade)
       assert.equal(await page.isVisible('#gap-title'),metric==='gap')
       if(metric==='gap') assert.equal(await text('#delta'),code==='H30269'?'3.5146':'3.2746')
       if(code==='H30269' && metric==='gap' && years===10) {
         await page.locator('#try').evaluate(el=>el.scrollIntoView())
         await shot('mobile-gap')
       }
       assert((await text('#explanation')).includes(String(expected.threshold)))
     }
   }
 }
 assert.equal(await text('#rank'),'22.77')
 await click('.display .previous')
 assert.equal(await text('.count'),'06 / 06')
 await click('.picture')
 await page.keyboard.press('ArrowRight')
 assert.equal(await text('#lightbox .count'),'01 / 06')
 await page.keyboard.press('Escape')
 assert(!await page.isVisible('#lightbox'))
 const cdp=await page.context().newCDPSession(page)
 const {x,y,width,height}=await page.locator('.picture').boundingBox()
 for(const [type,px] of [['touchStart',.8],['touchMove',.4],['touchEnd',0]]) {
   await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:px?[{x:x+width*px,y:y+height/2}]:[]})
 }
 await page.waitForFunction(()=>document.querySelector('.count').textContent==='02 / 06')
 for(let n=1;n<=6;n++) {
   await click('.steps button:nth-child('+n+')')
   await page.locator('#frame').evaluate(img=>img.decode())
   assert(await page.evaluate(()=>document.querySelector('.steps [aria-pressed=true] span').getBoundingClientRect().bottom<document.querySelector('#try').getBoundingClientRect().top))
 }
 await click('summary')
 assert(await page.isVisible('details p'))
 await click('.brand')
 assert(await page.evaluate(()=>document.querySelector('#movie').paused))
 await click('#watch')
 await page.waitForFunction(()=>document.querySelector('#movie').currentTime>.15)
 await click('#sound')
 assert(!await page.evaluate(()=>document.querySelector('#movie').muted))
 await click('[data-film=walkthrough]')
 await page.waitForFunction(()=>document.querySelector('#line').textContent.length>0)
 assert.equal(await page.evaluate(()=>document.querySelector('#movie').textTracks[0].cues.length),12)
 await page.evaluate(()=>document.querySelector('#movie').currentTime=26)
 await page.waitForFunction(()=>document.querySelector('#line').textContent.includes('50.43'))
 await shot('mobile-demo')
 await click('#cc')
 assert(!await page.isVisible('#line'))
 await click('#cc')
 await click('.brand')
 await page.waitForFunction(()=>document.querySelector('#movie').paused)
 await page.setViewportSize({width:1440,height:900})
 await page.emulateMedia({reducedMotion:'no-preference'})
 await click('#watch')
 await page.waitForFunction(()=>document.querySelector('#movie').currentTime>.5)
 await page.waitForTimeout(650)
 assert(await page.evaluate(()=>document.querySelector('#movie').muted && document.querySelector('#movie').getBoundingClientRect().top>=69 && document.querySelector('#sound').getBoundingClientRect().bottom<=innerHeight))
 await click('#motion')
 assert(await page.evaluate(()=>document.querySelector('#movie').paused))
 await click('.brand')
 await click('#motion')
 await page.locator('.picture').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
 // Manual navigation keeps autoplay enabled. Only the pause button stops it.
 assert.equal(await text('#gallery-auto'),'暂停轮播')
 await click('#gallery-auto')
 assert.equal(await text('#gallery-auto'),'播放轮播')
 await click('#gallery-auto')
 await page.waitForFunction(()=>document.querySelector('.count').textContent==='01 / 06',null,{timeout:8500})
 await click('#gallery-auto')
 assert.equal(await text('#gallery-auto'),'播放轮播')
 assert.deepEqual(errors,[])
 console.log('Passed',url)
 }finally{await browser.close()}
})().catch(e=>{console.error(errors,e);process.exitCode=1})
