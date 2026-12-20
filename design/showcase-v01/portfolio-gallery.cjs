const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
process.chdir(__dirname)
process.env.ARCHIVE='1'
const {open,chromium,wait}=require('./site.cjs')
const out='build/works/'
fs.mkdirSync(out,{recursive:true})
const snap=require('../inputs/dashboard/snapshot.json'),calc=require('../../web/decision.js')
const views=[1,10].map(years=>calc.assess(snap,'H30269',false,Date.parse(snap.checked),{years}))
assert.deepEqual(views.map(v=>v.p[3]),[13.17,50.43])
const brand='<header><img src="../../web/mark.svg">红利指数观察</header>'
const stage=(cls,body,note)=>'<main class="'+cls+'">'+brand+body+'<footer>'+note+'</footer></main>'
const foot='红利低波<i></i>历史示例　2026.12.18'
const phone=`<div class="device"><div class="edge"></div><div class="key"></div><div class="key two"></div><div class="key three"></div><div class="rim"><div class="glass"><div class="display"><div class="lens"></div><img src="build/works/screen.png"></div></div></div></div>`
function dial(i){
 const v=views[i],p=v.p[3],a=-122+p*2.44
 const segs=Array.from({length:101},(_,j)=>`<line transform="rotate(${-122+j*2.44})" x1="0" x2="0" y1="-289" y2="${j%10===0?-255:j%5===0?-265:-273}" stroke="${j<=p?'#ff943c':j%10===0?'#dbdada':'#68686a'}" stroke-width="${j%10===0?4:2.3}" stroke-linecap="round"/>`).join('')
 return `<article><div class="dial"><svg width="690" height="690" viewBox="-345 -345 690 690">
 <circle r="307" stroke="#898989" stroke-opacity=".38" stroke-width="1" fill="none"/><circle r="236" stroke="#898989" stroke-opacity=".2" fill="none"/>
 ${segs}<g transform="rotate(${a})"><path d="M0 -299V-245" class="glow"/><circle cy="-298" r="8" class="spark"/></g>
 <text x="-209" y="187">0%</text><text x="209" y="187">100%</text><text x="0" y="-215">50%</text></svg>
 <div class="read"><label>近 ${i?10:1} 年</label><b>${i?'合理':'低估'}</b><strong>估值分位 ${p.toFixed(2)}%</strong></div></div></article>`
}
async function capture(browser){
 const p=await open(browser,true)
 await p.locator('.brand').evaluate(e=>{e.lastChild.textContent='红利指数观察'})
 await p.screenshot({path:out+'screen.png'})
 await p.click('#reason')
 const rows=await p.locator('.facts .fact').evaluateAll(els=>els.map(row=>[...row.children].map(c=>c.innerText)))
 assert.equal(rows.length,5);console.log(rows)
 await p.click('#dismiss')
 await p.setViewportSize({width:950,height:900})
 await p.click('button.card[data-key="3"]')
 await p.mouse.move(1,2)
 await wait(900)
 console.log(await p.locator('#trend').innerText())
 await p.locator('#trend').screenshot({path:out+'plot.png'})
 await p.close()
 fs.writeFileSync(out+'facts.json',JSON.stringify(rows))
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try {
 if(!process.argv.includes('--layout'))await capture(browser)
 const rows=JSON.parse(fs.readFileSync(out+'facts.json'))
 const cards=rows.map((row,i)=>'<div class="fact '+(!i?'hint':row[3]==='低估'?'low':'')+'">'+row.filter((_,k)=>k!==1).map(t=>'<span>'+t+'</span>').join('')+'</div>').join('')
 const scenes=[
 stage('three','<img class="medal" src="../keyframes/disc.png">'+phone+'<section><h1>红利低波，<br>现在<em>贵吗？</em></h1><p>在看板上选中指数，<br>先看估值结论和简短解读。</p></section>',foot+'<i></i>手机界面示意'),
 stage('why','<section><h1>为什么会有<br><em>这个判断？</em></h1><p>点开「查看判断依据」。<br>这一天，股息率处在合理区间，<br>两项利差却都显示低估。</p></section><div class="panel"><h2>判断依据<span>近十年</span></h2>'+cards+'</div>',foot+'<i></i>指标对照'),
 stage('history','<h1 class="wideTitle">点开股息率，看看<em>过去的走势。</em></h1><img class="plot" src="build/works/plot.png">',foot+'<i></i>历史走势'),
 stage('windows','<h1 class="wideTitle">换个区间，<em>估值判断会变吗？</em></h1><div class="pair">'+dial(0)+dial(1)+'</div>',foot+'<i></i>股息率的估值分位'),
 stage('archive','<img class="stack" src="build/stack.png"><section><h1>每天<em>自动更新</em>，<br>历史随时查。</h1><p>云端每天检查最新数据。<br>同一交易日的数据齐了，<br>就自动归档，同步到看板。</p></section>','数据更新流程示意')
 ]
 const page=await browser.newPage({viewport:{width:1920,height:1200}})
 const session=await page.context().newCDPSession(page)
 for(let i=0;i<6;i++){
 if(i===0)await page.goto(pathToFileURL(path.resolve('portfolio-cover.html')).href)
 else await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><link rel="stylesheet" href="../keyframes/layout.css"><link rel="stylesheet" href="show.css"><link rel="stylesheet" href="portfolio-layout.css"><body>'+scenes[i-1]+'</body></html>')
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(e=>e.decode()))})
 const {data}=await session.send('Page.captureScreenshot',{format:'webp',quality:93})
 fs.writeFileSync(out+(i+1)+'.webp',Buffer.from(data,'base64'))
 }
 }finally{await browser.close()}
})()
