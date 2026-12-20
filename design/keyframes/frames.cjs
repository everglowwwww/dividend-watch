const { chromium }=require('playwright-core')
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const d=require('./sample.json')
const out=path.resolve('../../output/候选/关键画面-v01')
fs.mkdirSync(out+'/预览',{recursive:true})
const demo=process.argv.includes('--proof')
const html=(s)=>`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><link rel="stylesheet" href="layout.css"><body>${s}</body></html>`
const brand='<header><img src="../../web/mark.svg">红利观察<span>Dividend Watch</span></header>'
const foot=(i)=>`<footer>红利低波 <code>H30269</code><i></i>历史数据演示 <code>2026.12.18</code>${i===3?'<i></i>手机视口模拟':''}</footer>`
const disc='<img class="medal" src="'+(demo?'test':'disc')+'.png">'
const change=x=>(x+2)/8*100
const bars=d.counts.map((n,i)=>n?`<b class="${i===Math.floor(change(d.spread)*.56)?'now':''}" style="--v:${n/Math.max(...d.counts)};--pos:${(i+.5)/56*100}%"></b>`:'').join('')
const ticks=Array.from({length:81},(_,i)=>`<i style="left:${i*1.25}%;height:${i%10?i%5?10:17:23}px">${i%10?'':'<code>'+(i/10-2)+'</code>'}</i>`).join('')
const chart=`<aside style="--current:${change(d.spread)}%;--threshold:${change(d.entry)}%">
  <div class="graph">${bars}<div class="guide"></div><div class="axis">${ticks}</div>
  <div class="pin"><strong>${d.spread.toFixed(2)}</strong></div></div>
  <div class="legend">近十年股息率差分布 <span>·</span> 2,429 个交易日</div>
  <div class="bound">低估区间 ≥ ${d.entry} 个百分点</div>
</aside>`
const phone=`<div class="device"><div class="edge"></div><div class="key"></div><div class="key two"></div><div class="key three"></div><div class="rim"><div class="glass"><div class="display"><div class="lens"></div><img src="screen.png"></div></div></div></div>`
const frames=[
 `<main class="one">${disc}${brand}
 <section><div class="label">红利低波 · 股息率</div><div class="big">${d.yield}<em>%</em></div><h1>算便宜吗？</h1></section>${foot(1)}</main>`,
 `<main class="two">${brand}${chart}<section>
 <h2>股息率比国债收益率高</h2><div class="big">${d.spread.toFixed(2)}<small>个百分点</small></div>
 <div class="formula">股息率 ${d.yield}% <span>−</span> 十年期国债 ${d.bond}%</div>
 <div class="rank">股息率差的近十年估值分位 <b>${d.rank}%</b><u>低估</u></div></section>${foot(2)}</main>`,
 `<main class="three">${disc}${phone}${brand}<section><h1>看懂红利估值，<br>再决定<em>。</em></h1>
 <p>股息率 <b>5.02%</b> 仍在合理区间。<br>国债利率偏低，拉大了股息率差。<br>若利率回升，这一优势可能减弱。</p></section>${foot(3)}</main>`
]
const names=['01-yield','02-spread','03-decision']
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage({viewport:{width:1920,height:1200},deviceScaleFactor:1})
 for(let i=0;i<frames.length;i++){
    fs.writeFileSync('artboard.html',html(frames[i]))
    await page.goto(pathToFileURL(path.resolve('artboard.html')).href)
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(e=>e.decode()))})
    await page.screenshot({path:out+'/'+names[i]+'.png'})
 }
 fs.unlinkSync('artboard.html')
 const images=names.map(n=>'<img src="'+n+'.png">').join('')
 const content='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>红利观察 · 三帧预览</title><style>*{margin:0}body{background:#202022;display:grid;justify-items:center;gap:12px}img{display:block;width:min(100vw,1920px);aspect-ratio:1.6;object-fit:cover}@media(max-width:450px){img{aspect-ratio:1.5}img:last-child{object-position:35% center}}</style>'+images+'</html>'
 fs.writeFileSync(out+'/index.html',content)
 await page.goto(pathToFileURL(out+'/index.html').href)
 for(const width of [320,390,960]){
    await page.setViewportSize({width,height:(width===390?260:width*5/8)*3+24})
    if(width===320)await page.addStyleTag({content:'img{aspect-ratio:1.6!important}'})
    if(width===390) await page.reload()
    await page.waitForTimeout(180); await page.screenshot({path:out+'/预览/'+width+'.png',fullPage:false})
 }
 }finally{await browser.close()}
})()
