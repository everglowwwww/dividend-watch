'use strict'
const $=id=>document.getElementById(id)
let dataset, view
const code=new URLSearchParams(location.search).get('code')
let range=stats.parseRange(location.search)
if(code==='000922')$('which').value=code
const fixed=(n,d=2)=>n.toFixed(d)
const spread=n=>fixed(n,4)+' 个百分点'
const study=JSON.parse($('btData').textContent)
const percent=x=>fixed(x*100)+'%'
const money=x=>Math.round(x).toLocaleString('zh-CN')
const dateLabel=d=>d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6)
const gradeNames=['严重低估','低估','合理','高估','严重高估']
const thresholdNumber=x=>Number(x.toFixed(4)).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:4})
function standards(name){
  const {rows,r,p}=view
  $('thresholdPeriod').textContent=`${name} · ${view.label} · ${dateLabel(rows[0][0])} 至 ${dateLabel(r[0])} · ${rows.length} 个有效交易日。切换上方指数可查看另一套范围。`
  $('valuationThresholds').innerHTML=[[5,'股息率差','个百分点'],[3,'股息率2','%'],[4,'盈利收益率差','个百分点'],[2,'市盈率2','倍']].map(([k,label,unit])=>{
    const segments=stats.bands(rows,k),current=stats.level(p[k])
    const range=({min,max})=>min===null?'x &lt; '+thresholdNumber(max):max===null?'x ≥ '+thresholdNumber(min):thresholdNumber(min)+' ≤ x &lt; '+thresholdNumber(max)
    return `<div class="threshold-card" data-metric="${k}"><h4>${label}<span>${unit}</span></h4><p>期末 <b>${thresholdNumber(r[k])}${unit}</b> · <span class="badge l${current}">${gradeNames[current]}</span><br><span class="hint">${view.label}估值分位 ${fixed(p[k])}%</span></p><table class="study"><thead><tr><th scope="col">估值分档</th><th scope="col">指标范围</th></tr></thead><tbody>${gradeNames.map((text,i)=>`<tr class="${i===current?'current-band':''}"><th scope="row">${text}${i===current?' · 当前':''}</th><td>${segments.filter(s=>s.level===i).map(range).join(' 或 ')||'并列值跨档，无对应区间'}</td></tr>`).join('')}</tbody></table></div>`
  }).join('')
  const count=rows.filter(row=>row[5]<=r[5]).length
  $('whyGrade').textContent=`以${name}的股息率差为例，${rows.length} 个交易日中，有 ${count} 天的利差不高于当前 ${thresholdNumber(r[5])} 个百分点。估值分位为 100% − ${count} ÷ ${rows.length} × 100% ≈ ${fixed(p[5])}%，落入“${gradeNames[stats.level(p[5])]}”档。这就是首页标签的计算依据。`
  const hypotheticSpread=Math.round((5-r[8])*10000)/10000
  const hypotheticalYield=view.d[3].rank(5),hypotheticalRank=view.d[5].rank(hypotheticSpread)
  $('fivePercent').textContent=`按本期${name}的历史样本，假设股息率恰好是 5%，股息率估值分位为 ${fixed(hypotheticalYield)}%，属于“${gradeNames[stats.level(hypotheticalYield)]}”。按当日国债利率 ${thresholdNumber(r[8])}% 计算，股息率差为 ${thresholdNumber(hypotheticSpread)} 个百分点，分位为 ${fixed(hypotheticalRank)}%，属于“${gradeNames[stats.level(hypotheticalRank)]}”。这说明固定收益水平参照和历史分档可能给出不同的信息。`
}
function grid(headers,rows){
  return '<table class="study"><thead><tr>'+headers.map(h=>`<th scope="col">${h}</th>`).join('')+
    '</tr></thead><tbody>'+rows.map(([name,...data])=>`<tr><th scope="row">${name}</th>${data.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')+'</tbody></table>'
}
function backtest(){
  const code=$('btCode').value,group=$('btGroup').value,x=study[code]
  const windows=x.result[group],{fixed:base,rule,only}=x.plans
  $('btAsOf').textContent=`${dateLabel(x.last.date)} · ${x.name}的点位分位为 ${fixed(x.last.p[1])}%，股息率差分位为 ${fixed(x.last.p[5])}%。当日判断为“${x.last.title}”。该日尚无后续收益，未计入下表。`
  const measures=[['完整窗口','n'],['不重叠窗口','nonOverlap'],['一次买入中位','ret'],['最差期末收益','min'],
    ['回撤中位','dd'],['最差回撤','worst'],['分12期中位','dca'],['分12期最差回撤','dcaWorst'],['一次买入胜率','win']]
  $('btEvents').innerHTML=grid(['持有期','1年','3年','5年'],measures.map(([label,k])=>[label,...windows.map(w=>
    k==='n'?w.n:!w.n?'—':k==='nonOverlap'?w[k]:percent(w[k]))]))+
    '<p class="hint">胜率为一次买入跑赢分 12 期的窗口占比。不重叠窗口按起始日依次选取。横线表示没有持满该期限的样本。</p>'+
    (code==='H30269'?'<p>红利低波最早在 2022 年 3 月满足 2,000 日要求，暂时没有 5 年结果。</p>':'')+
    (group==='high'?'<p class="live">'+(code==='H30269'?
      '换成逐日观察，2025 年 6 月 25 日点位分位 99.96%，股息率差分位 4.77%，看板规则给出分批买入。次日收盘买入，持有一年含息亏损 10.01%，期间最大回撤 12.87%。':
      '换成逐日观察，2021 年 9 月 10 日点位分位 99.22%，股息率差分位 27.14%，规则只支持维持定投。下个交易日一次买入，持有三年含息亏损 4.62%，期间最大回撤 18.39%。')+'</p>':'')
  $('btCash').innerHTML=`<p>${dateLabel(base.start)} 起投入 ${base.months} 期，共 ${money(base.total)} 元。下表为期末总资产和账户回撤。</p>`+
    grid(['投入方式','资产（元）','含现金（元）','最大回撤'],[['普通定投',base],['按规则',rule],['只等买点',only]].map(
      ([key,v])=>[key,money(v.value),money(v.cash),percent(v.dd)]))+
    '<p class="live">'+(code==='H30269'?'57 个月中有 39 次分批买入、18 次维持定投，没有暂停积累的现金可供加仓。两种方案每月投入相同。':
    '85 个月中只有 3 个月触发观望，按规则执行的期末资产比定投多 23.66 元，回撤相同。')+
    ' 两条指数都没有显示出稳定的择时优势。</p>'
}
$('btGroup').onchange=backtest
$('btCode').onchange=()=>{
  $('which').value=$('btCode').value
  $('which').onchange()
  $('backtest').scrollIntoView()
}
function simulate(){
  const r=view.r
  const shift=+$('shift').value/100
  $('delta').textContent=(shift>0?'+':'')+fixed(shift)+' 个百分点'
  $('results').innerHTML=`<span>国债收益率<b>${fixed(r[8]+shift,4)}%</b></span>
    <span>股息率差<b>${fixed(r[5]-shift)}</b>个百分点</span>
    <span>盈利收益率差<b>${fixed(r[4]-shift)}</b>个百分点</span>`
}
function show(){
  const c=$('which').value
  if(dataset&&!stats.windowOf(dataset.series[c],range.years,range.start,range.end).length)range={years:10}
  const query=new URLSearchParams(stats.rangeQuery(range));query.set('code',c)
  $('return').href=$('back').href=document.querySelector('.return-link').href='/?'+query+'#'+c
  $('historyLink').href='/?'+query+'#history'
  $('btCode').value=c
  backtest()
  if(!dataset)return
  view=decisions.assess(dataset,c,false,Date.now(),range)
  if(!view){range={years:10};view=decisions.assess(dataset,c)}
  const {r,pointText,title,summary}=view
  const d=r[0]
  $('asof').textContent=`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6)} 收盘`
  $('guideRange').textContent=`${view.label} · ${dateLabel(view.rows[0][0])} 至 ${dateLabel(r[0])} · ${view.rows.length}个交易日`+(view.historical?' · 历史回看':'')
  const name=$('which').selectedOptions[0].text
  standards(name)
  document.querySelectorAll('[data-num]').forEach(el=>{
    const k=+el.dataset.num
    el.textContent=fixed(r[k])+([7,3].includes(k)?'%':' 倍')
  })
  $('livePrice').textContent=`${name}在区间末日收于 ${fixed(r[1])} 点。${pointText} 股息率2的${view.label}估值分位为 ${fixed(view.p[3])}%，股息率差的估值分位为 ${fixed(view.p[5])}%。`
  $('priceCompare').innerHTML=grid(['点位分位','红利低波','中证红利'],[1,3,5,10,0].map(y=>[y?'近 '+y+' 年':'全部',...['H30269','000922'].map(key=>
    {const available=dataset.series[key].filter(row=>row[0]<=r[0]);return available.length?fixed(stats.distribution(stats.windowOf(available,y),1).current)+'%':'—'})]))
  $('liveDiv').textContent=`按${name}的股息率2估算，每 1 万元持仓对应的历史年度现金股息约 ${Math.round(r[3]*100)} 元。按整体法估算则是 ${Math.round(r[7]*100)} 元。`
  $('liveDS').textContent=`${fixed(r[3])}% − ${fixed(r[8],4)}% = ${spread(r[5])}`
  $('liveES').textContent=`(100 ÷ ${fixed(r[2])})% − ${fixed(r[8],4)}% ≈ ${spread(r[4])}`
  $('liveEarnings').textContent=`按${name}本期数据折算，1 万元持仓对应的企业盈利约为 ${Math.round(10000/r[2]).toLocaleString('en-US')} 元，历史年度现金股息约为 ${Math.round(r[3]*100)} 元。盈利和分红的统计期可能不同，基金实际派息还取决于基金的分红政策。`
  $('liveRule').innerHTML=`<b>${name} · ${title}</b><br>${summary}`
  $('experiment').hidden=false
  $('shift').value=0
  simulate()
}
$('shift').oninput=simulate
$('reset').onclick=()=>{$('shift').value=0;simulate()}
$('which').onchange=()=>{
  const query=new URLSearchParams(stats.rangeQuery(range));query.set('code',$('which').value)
  history.replaceState(null,'','?'+query+location.hash)
  show()
}
const topics=[...document.querySelectorAll('.toc a')]
function focusTopic(){
  const section=topics.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<130).at(-1)||topics[0]
  for(const a of topics)a.classList.toggle('active',a===section)
  const toc=section.parentElement
  if(toc.scrollWidth>toc.clientWidth)toc.scrollLeft=section.offsetLeft-toc.offsetLeft-12
}
window.addEventListener('scroll',focusTopic,{passive:true})
show()
fetch('/snapshot.json?t='+Date.now(),{cache:'no-store'}).then(res=>res.json()).then(data=>{
  dataset=data
  show()
  if(location.hash)$(location.hash.slice(1))?.scrollIntoView()
}).catch(()=>{$('asof').textContent='示例数据暂不可用'}).finally(focusTopic)
