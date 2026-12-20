const fs=require('fs'),{chromium}=require('playwright-core'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url')
const folders=[fs.readFileSync('build/unzip.txt','utf8'),process.argv[2]||'build/deliver']
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
 for(const [i,w] of [1440,390].entries()){
 const context=await browser.newContext({viewport:{width:w,height:i?844:980},isMobile:!!i,hasTouch:!!i,offline:true})
 const p=await context.newPage()
 let errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push(r.url())})
 p.setDefaultTimeout(6000)
 await p.goto(pathToFileURL(path.resolve(folders[i],'index.html')).href)
 const shot=async name=>{await p.waitForTimeout(200);await p.screenshot({path:'build/test-'+w+name+'.png',fullPage:true})}
 const check=async()=>{assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert((await p.locator('h1').innerText()).includes('红利指数观察'))}
 const video=async (t,sec)=>{
  await p.waitForFunction(()=>document.querySelector('video').readyState>=1)
  assert.equal(await p.locator('video').evaluate(v=>v.duration),sec)
  await p.locator('video').evaluate(async(v,t)=>{v.currentTime=t;await v.play()},t)
  await p.waitForFunction(t=>document.querySelector('video').currentTime>t+.3,t)
 }
 await check();await shot('film')
 await video(1.99,20)
 await p.evaluate(()=>window.oldVideo=document.querySelector('video').tagName&&document.querySelector('video'))
 await p.click('[data-id=gallery]');assert(await p.evaluate(()=>oldVideo.paused))
 for(const tab of ['gallery','screens']){
  await p.click('[data-id='+tab+']')
  for(let n=0;n<6;n++){
   await p.locator('#dots button').nth(n).click()
   const dims=await p.locator('#stage img').evaluate(async x=>{await x.decode();return[x.naturalWidth,x.naturalHeight]})
   assert.deepEqual(dims,tab==='gallery'?[1920,1200]:n===5?[780,1688]:[1440,900])
   const orig=await p.locator('.links a').evaluate(a=>a.href)
   await p.evaluate(async url=>{const image=new Image();image.src=url;await image.decode()},orig)
   await check()
   if(n===4&&tab==='gallery'||n===5&&tab==='screens')await shot(tab)
  }
  await p.keyboard.press('ArrowRight');assert((await p.locator('#time').innerText()).startsWith('01'))
  if(i){
    const c=await p.context().newCDPSession(p)
    for(const [type,x] of [['touchStart',318],['touchMove',147],['touchEnd',0]])await c.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:212}]:[]})
    await p.waitForTimeout(260)
    assert((await p.locator('#time').innerText()).startsWith('02'))
  }
 }
 await p.click('[data-id=demo]');await video(15.99,46)
 const cc=p.locator('.links button').first()
 assert.deepEqual(await p.locator('video').evaluate(v=>[v.textTracks[0].mode,v.textTracks[0].cues.length,v.textTracks[0].activeCues.length]),['hidden',fs.readFileSync('captions.zh.vtt','utf8').match(/-->/g).length,1])
 await p.locator('video').evaluate(v=>v.pause());await shot('demo');assert((await p.locator('#subtitle').innerText()).includes('3.5146'))
 await cc.click();assert.equal(await cc.getAttribute('aria-pressed'),'false')
 await cc.click();await check()
 await p.locator('video').evaluate(v=>{v.src=document.querySelector('.links a').href})
 await video(39.66,46)
 await p.locator('video').evaluate(v=>v.pause())
 assert.deepEqual(errors,[])
 console.log('offline viewer passed',w)
 await context.close()
 }
 }finally{await browser.close()}
})()
