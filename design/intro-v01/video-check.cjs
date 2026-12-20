// Run with the local preview active. Optional FFMPEG enables a genuine all-black input.
const {chromium}=require('playwright-core')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const path=require('node:path')
const url=process.argv[2] || 'http://127.0.0.1:8796/'
const out=path.resolve(__dirname,'../../output/候选/Showcase-v01')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  const page=await browser.newPage({viewport:{width:818,height:1195}})
  page.setDefaultTimeout(8000)
  const video=page.locator('#movie')
  const src=async ext=>page.waitForFunction(ext=>{
   const v=document.querySelector('#movie')
   return v.currentSrc && new URL(v.currentSrc).pathname.endsWith(ext) && !v.paused && v.currentTime>.3 && v.readyState>=2
  },ext)
  async function visible(name){
   // Check the final composited screenshot, excluding native controls, corners and edges.
   const png=await video.screenshot({path:path.join(out,name+'.png')})
   const lit=await page.evaluate(async data=>{
     const image=new Image()
     image.src='data:image/png;base64,'+data
     await image.decode()
     const c=document.createElement('canvas')
     c.width=128;c.height=80
     const ctx=c.getContext('2d')
     ctx.drawImage(image,0,0,c.width,c.height)
     return ctx.getImageData(5,6,118,53).data.filter((v,i)=>i%4===0 && v>70).length
   },png.toString('base64'))
   console.log(name,lit,'lit samples')
   assert(lit>30,'Empty rendered frame '+name)
   return png
  }
  await page.goto(url+'#try')
  await page.click('nav a[href="#film"]')
  await src('film.webm')
  const first=await visible('film-start')
  await page.click('#sound')
  await video.evaluate(v=>{v.currentTime=10.4})
  await page.waitForFunction(()=>document.querySelector('video').currentTime>10.55)
  assert(!first.equals(await visible('film-middle')))
  await page.click('#alternate')
  await src('film.mp4')
  assert(await video.evaluate(v=>!v.muted && v.currentTime>=10))
  await visible('film-mp4')
  await page.click('#sound')
  await page.click('[data-film="walkthrough"]')
  await src('walkthrough.mp4')
  await visible('demo-playing')
  await page.click('[data-film="film"]')
  await src('film.mp4')
  await page.click('#alternate')
  await src('film.webm')
  await video.evaluate(v=>{v.currentTime=19.65})
  await page.waitForFunction(()=>document.querySelector('video').currentTime<1)
  await src('film.webm')
  await visible('film-loop')
  await page.setViewportSize({width:390,height:844})
  await page.click('.brand')
  await page.waitForFunction(()=>document.querySelector('video').paused)
  await page.click('#watch')
  await src('film.webm')
  await visible('film-mobile')
  if(url.startsWith('http')){
   const sources=['error']
   if(process.env.FFMPEG) sources.push('black')
   for(const fail of sources) {
    const black=fail==='black' && execFileSync(process.env.FFMPEG,['-v','error','-f','lavfi','-i','color=c=black:s=320x200:r=24:d=6','-c:v','libvpx-vp9','-f','webm','pipe:1'])
    await page.route('**/film.webm',r=>black?r.fulfill({contentType:'video/webm',body:black}):r.abort())
    await page.goto(url+'?simulate='+fail+'#film')
    await src('film.mp4')
    await visible('film-recovered-'+fail)
    await page.unroute('**/film.webm')
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
