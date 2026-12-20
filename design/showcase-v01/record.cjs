const {open,chromium,wait}=require('./site.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
fs.mkdirSync('build/screens',{recursive:true})
const pointer=()=>{
 let e,x=-70,y=-70
 function place(){
 const parent=document.querySelector('dialog[open]')||document.body
 if(!e){
 e=document.createElement('div')
 e.id='dw-record-pointer'
 e.style.cssText='width:30px;height:36px;position:fixed;z-index:2147483646;pointer-events:none;left:0;top:0;filter:drop-shadow(1px 2px 2px #0008);contain:layout;'
 e.innerHTML='<svg width="30" height="36" viewBox="0 0 30 36"><path stroke-linejoin="round" stroke="#111" stroke-width="1.7" fill="#fff" d="M3 2L5 27L11 21L16 31L22 28L16 18L25 17Z"/></svg>'
 }
 if(navigator.maxTouchPoints)e.querySelector("svg").style.display="none";if(parent&&e.parentNode!==parent)parent.append(e)
 e.style.transform='translate3d('+(x-3)+'px,'+(y-2)+'px,0)'
 }
 document.addEventListener('mousemove',ev=>{x=ev.clientX;y=ev.clientY;place()})
 document.addEventListener('pointerdown',ev=>{
  x=ev.clientX;y=ev.clientY;place()
  let ring=document.createElement('i')
  ring.style.cssText='position:absolute;left:-16px;top:-17px;width:38px;height:38px;border:2px solid #ff842d;background:#ff842d36;border-radius:50%;'
  e.append(ring);ring.animate([{opacity:1,transform:'scale(.36)'},{opacity:0,transform:'scale(1.65)'}],420).finished.then(()=>ring.remove())
  for(let t of [30,120,330])setTimeout(place,t)
 },true)
}
async function cast(page,name,duration,phone=false){
 const client=await page.context().newCDPSession(page)
 let frames=[],first=Date.now(),events=[]
 client.on('Page.screencastFrame',e=>{
   client.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
   frames.push({at:Math.round(e.metadata.timestamp*1000),jpeg:Buffer.from(e.data,'base64')})
 })
 await client.send('Page.startScreencast',{format:'jpeg',quality:98,maxWidth:phone?780:1440,maxHeight:phone?1688:900,everyNthFrame:1})
 await wait(300)
 first=Date.now()
 const elapsed=()=>Date.now()-first
 const at=async sec=>{await wait(Math.max(0,sec*1000-elapsed()))}
 let px=680,py=395
 const move=async (sel,start,length=.67,click=true)=>{
  await at(start)
  let pos=Array.isArray(sel)?sel:await page.locator(sel).first().evaluate(e=>{const r=e.getBoundingClientRect();return [r.x+r.width*.5,r.y+r.height*.5]})
  let [x,y]=pos
  assert(x>0&&x<1440&&y>0&&y<900,JSON.stringify(pos))
  let began=Date.now(),u=0
  do{
    u=Math.min(1,(Date.now()-began)/(1000*length))
    let a=u*u*(3-2*u)
    await page.mouse.move(px+(x-px)*a,py+(y-py)*a-24*Math.sin(Math.PI*a))
    if(u<1)await wait(14)
  }while(u<1)
  px=x;py=y
  if(click){
    await wait(90)
    events.push([sel,elapsed()]);await page.mouse.down();await wait(84);await page.mouse.up()
  }
 }
 const wheel=async (sel,offset,start)=>{
   await at(start)
   const box=await page.locator(sel).boundingBox()
   const dist=Math.round(box.y-offset)
   let done=0
   for(let i=1;i<=24;i++){
     const amount=Math.round(dist*(.5-.5*Math.cos(i*Math.PI/24)))
     await page.mouse.wheel(0,amount-done);done=amount;await wait(20)
   }
   await wait(240)
   events.push([sel,elapsed(),(await page.locator(sel).boundingBox()).y])
 }
 const still=async filename=>{
   const cursor=page.locator('#dw-record-pointer')
   // Screenshots are captured separately below. Do not hide or repaint the pointer mid recording.
   assert((await page.locator('body').innerText()).includes(filename))
 }
 const finish=async()=>{
   await at(duration)
   if(elapsed()>duration*1000+500)throw Error(name+' timing '+elapsed())
   await client.send('Page.stopScreencast');await client.detach()
   assert(frames.length>2)
   const dir='build/'+name
   fs.mkdirSync(dir,{recursive:true})
   for(const [i,v] of frames.entries())fs.writeFileSync(dir+'/'+i+'.jpg',v.jpeg)
   const pts=frames.map(f=>f.at-first)
   assert(pts[0]<400&&pts.at(-1)>1000)
   fs.writeFileSync(dir+'/info.json',JSON.stringify({duration,events,pts}))
   console.log(name,frames.length,pts[0],pts.at(-1),events)
 }
 return {move,at,wheel,still,finish}
}
async function screens(b){
 const p=await open(b)
 const shot=async(n)=>{await wait(410);await p.screenshot({path:'build/screens/'+n+'.png'})}
 await shot('01-dashboard')
 await p.click('#reason');await shot('02-reason');await p.click('#dismiss')
 await p.click('#help');await p.locator('.threshold-card').first().waitFor()
 await p.evaluate(()=>scrollTo(0,document.querySelector('#valuationThresholds').getBoundingClientRect().top+scrollY-91))
 await shot('03-guide')
 await p.goBack();await p.waitForSelector('#cards');await p.click('[data-y="1"]');await shot('04-year')
 await p.click('[data-y="10"]');await p.click('[data-code="000922"]');await p.click('#pointRanks');await shot('05-comparison')
 await p.close()
 const m=await open(b,true)
 await m.screenshot({path:'build/screens/06-mobile.png'})
 await m.close()
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 const mode=process.argv[2]||'all'
 try{
 if(['all','desktop'].includes(mode)){
 const p=await open(b);await p.addInitScript(pointer);await p.evaluate(pointer)
 await p.mouse.move(680,395)
 const a=await cast(p,'a',11)
 await a.move('[data-key="3"]',.7,.8,false)
 await a.move('[data-key="5"]',2.45,.65,false)
 await a.move('#reason',4.01,.59)
 await a.still('这次判断看了什么')
 await a.move([895,445],5.1,.8,false)
 await a.move('#dismiss',8.09,.62)
 await a.move('#help',9.62,.66)
 await a.finish()
 await p.locator('.threshold-card').first().waitFor()
 await p.mouse.move(680,395)
 const g=await cast(p,'b',9)
 await g.wheel('#gradeStandard',135,1.00)
 await g.move([1042,226],2.20,.52,false)
 await g.wheel('#thresholdPeriod',93,4.02)
 await g.move([678,326],5.12,.53,false)
 await g.still('3.1311')
 await g.finish()
 await p.goBack();await p.waitForSelector('#cards');await wait(830)
 await p.mouse.move(680,395)
 const c=await cast(p,'c',17)
 await c.move('[data-y="1"]',.36,.70)
 await c.move('[data-key="3"]',1.65,.68,false)
 await c.still('13.17%')
 await c.move('[data-y="10"]',4.56,.62)
 await c.move('[data-key="3"]',5.68,.63,false)
 await c.still('50.43%')
 await c.move('[data-code="000922"]',8.23,.68)
 await c.still('5,565.11')
 await c.move('#pointRanks',10.6,.78)
 await c.move([874,436],12.18,.52,false)
 await c.still('90.41%')
 await c.move('#dismiss',15.53,.6)
 await c.finish();await p.close()
 }
 if(['all','phone'].includes(mode)){
 const m=await open(b,true);await m.evaluate(pointer)
 const q=await cast(m,'m',9,true)
 await q.at(2.37);await m.tap('#updates')
 await q.at(3.2);await q.still('数据如何保存')
 await q.at(7.08);await m.tap('#dismiss')
 await q.finish();await m.close()
 }
 if(['all','screens'].includes(mode))await screens(b)
 }finally{await b.close()}
})()
