const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert/strict')
const {pathToFileURL}=require('url')
const snap=require('../../dist/snapshot.json'),calc=require('../../web/decision.js'),stats=require('../../web/stats.js')
const views=[1,10].map(years=>calc.assess(snap,'H30269',false,Date.parse(snap.checked),{years}))
const thresholds=views.map(v=>stats.lowEntry(v.rows,3,v.r[3]).threshold)
assert.deepEqual([views[0].p[3],views[1].p[3],views[1].r[3],...thresholds],[13.17,50.43,5.02,4.94,5.57])
const dir='build/art'
fs.mkdirSync(dir,{recursive:true})
const base='../keyframes/'
const brand='<header><img src="../../web/mark.svg">红利指数观察<span>Dividend Watch</span></header>'
const foot=extra=>'<footer>红利低波 <code>H30269</code><i></i>历史数据演示 <code>2026.12.18</code>'+(extra?'<i></i>'+extra:'')+'</footer>'
const stage=(cls,body,extra='')=>'<main class="'+cls+'">'+brand+body+foot(extra)+'</main>'
const line=(x,y,x2,y2,text)=>`<path d="M${x} ${y}h-117L${x2+87} ${y2}H${x2}" fill="none" stroke="#9e9da0" stroke-width="1.7"/><circle cx="${x}" cy="${y}" r="7" class="spark"/><text x="${x2-21}" y="${y2+10}" text-anchor="end" fill="#dcdada" font-size="30">${text}</text>`
const stack=stage('archive',`<img class="stack" src="build/stack.png">
<svg width="1920" height="1200" style="position:absolute"> ${line(1164,422,925,324,'官方取数')}${line(1164,675,925,588,'历史归档')}${line(1164,924,925,852,'网页同步')}</svg>
<section><h1>电脑关机后，<br><em>云端</em>自动更新。</h1>
<p>每天北京时间 <strong>21:37</strong>，<br>自动检查中证指数与中债数据。<br>同一天的数据齐了，再写入历史库。</p></section>`,'更新流程示意')
const ticks=Array.from({length:121},(_,i)=>`<line x1="${i*14}" x2="${i*14}" y1="0" y2="${i%20===0?42:i%10===0?29:i%2===0?17:11}" stroke="${i%20===0?'#d9d9d9':'#656567'}" stroke-width="${i%10===0?2:1.3}"/>${i%20?'':'<text text-anchor="middle" x="'+(14*i)+'" y="92" font-size="30" fill="#aaa">'+(i/20)+'%</text>'}`).join('')
const eq=stage('compare',`<div class="equation"><div><label>股息率 2</label>5.02<em>%</em></div><i>−</i><div><label>十年期国债收益率</label>1.5054<em>%</em></div><i>≈</i><div><label>股息率差</label>3.51<small>个百分点</small></div></div>
<svg class="ruler" width="1920" height="360"><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ff8b2800"/><stop offset="100%" stop-color="#ff891830"/></linearGradient></defs><g transform="translate(120 202)">${ticks}<path d="M0 0H1680" stroke="#79797c" stroke-width="2"/>
<rect x="421.512" y="-118" height="118" width="984.088" fill="url(#g)"/>
<path d="M421.512 0H1405.6" class="glow"/>${[[421.512,'1.5054%'],[1405.6,'5.02%']].map(([x,v])=>`<circle cx="${x}" cy="0" r="10" class="spark"/><text x="${x}" y="-63" text-anchor="middle" fill="#fff5e8" font-size="43">${v}</text>`).join('')}
<text x="913.56" y="-62" text-anchor="middle" fill="#ffa057" font-size="41">相差 3.5146 个百分点</text></g></svg>`)
function dial(i){
 const v=views[i],p=v.p[3],a=-122+p*2.44
 const segs=Array.from({length:101},(_,j)=>`<line transform="rotate(${-122+j*2.44})" x1="0" x2="0" y1="-289" y2="${j%10===0?-255:j%5===0?-265:-273}" stroke="${j<=p?'#ff943c':j%10===0?'#dbdada':'#68686a'}" stroke-width="${j%10===0?4:2.3}" stroke-linecap="round"/>`).join('')
 return `<article><div class="dial"><svg width="690" height="690" viewBox="-345 -345 690 690">
 <circle r="307" stroke="#898989" stroke-opacity=".38" stroke-width="1" fill="none"/><circle r="236" stroke="#898989" stroke-opacity=".2" fill="none"/>
 ${segs}<g transform="rotate(${a})"><path d="M0 -299V-245" class="glow"/><circle cy="-298" r="8" class="spark"/></g>
 <text x="-209" y="187">0%</text><text x="209" y="187">100%</text><text x="0" y="-215">50%</text></svg>
 <div class="read"><label>近 ${i?10:1} 年</label><b>${p.toFixed(2)}<span>%</span></b><strong>${i?'合理':'低估'}</strong></div></div><p>${v.rows.length.toLocaleString('en-US')} 个交易日　·　低估门槛 ≥ ${thresholds[i]}%</p></article>`
}
const chrono=stage('windows',`<h1>同样是 <em>5.02%</em>，换个区间看。</h1><div class="pair">${dial(0)}${dial(1)}</div>`,'表盘显示股息率 2 的估值分位')
const labels=['01-yield','02-archive','03-bond','04-spread','05-windows','06-decision']
const approved=['01-yield',null,null,'02-spread',null,'03-decision']
const backgrounds=[null,stack,eq,null,chrono,null]
const mobile=`<main class="mob">${brand}<section><h1>手机上，<br>也能查<em>更新记录。</em></h1><p>先核对最新交易日，<br>再看估值、收盘点位和国债利率<br>是否已经同步。</p></section><footer>浏览器模拟手机视口<i></i>390 × 844</footer><div class="holder"></div></main>`
;(async()=>{
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1920,height:1200}})
 async function render(body,file){
 fs.writeFileSync('render.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><link rel="stylesheet" href="../keyframes/layout.css"><link rel="stylesheet" href="show.css"><body>'+body+'</body></html>')
 await page.goto(pathToFileURL(path.resolve('render.html')).href)
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(e=>e.decode()))})
 await page.screenshot({path:file})
 }
 for(let i=0;i<6;i++){
 let f=dir+'/'+labels[i]+'.png'
 if(approved[i])fs.copyFileSync('../../output/候选/关键画面-v01/'+approved[i]+'.png',f)
 else await render(backgrounds[i],f)
 }
 await page.setViewportSize({width:1600,height:1000})
 await render(mobile,'build/mob.png')
 await page.setViewportSize({width:1600,height:100})
 const lines=fs.readFileSync('captions.zh.vtt','utf8').trim().split(/\n\n/).slice(1)
 for(let i=-1;i<lines.length;i++){
 let line=i<0?'':lines[i].split('\n').at(-1)
 await render('<div class="subtitle">'+line+'</div>','build/cap'+i+'.png')
 }
 fs.unlinkSync('render.html')
}finally{await browser.close()}
})()
