'use strict'
const $=id=>document.getElementById(id)
const paths={
  clock:'M3 5v5h5m-5-1a9.3 9.3 0 1 1 1 8M12 7v5l3 2',
  sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  arrow:'M9 6l6 6-6 6',info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.2',
  qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h2v3h5m-7 4h3m4 0v-1m0-6v-1',
  book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 11h18',
  expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  shrink:'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6',
  x:'M6 6l12 12M6 18L18 6',check:'M5 12l5 5 9-10',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  database:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12a9 3 0 1 0 18 0V6M3 12a9 3 0 1 0 18 0',
}
const icon=name=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
const names={H30269:'红利低波','000922':'中证红利'}
const labels=['日期','指数点位','市盈率2','股息率2','盈利收益率差','股息率差','市盈率1','股息率1','10年国债']
const units=['','点','倍','%','个百分点','个百分点','倍','%','%']
const colors=['','#eebf6b','#b19bff','#53d6b2','#689fff','#ff862e','#e589ad','#a3bd64','#d1d1d8']
const grades=['严重低估','低估','合理','高估','严重高估']
const core=[5,3,4,2]
const keys=[...core,7,6,8,1]
const dateText=d=>d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6)
const fmt=(v,n=2)=>Number.isFinite(v)?v.toFixed(n):'—'
const percent=v=>Number.isFinite(v)?fmt(v)+'%':'—'
const number=v=>v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const val=(k,v)=>k===1?number(v):fmt(v,k===8?4:2)+units[k]
const badge=p=>`<span class="badge l${stats.level(p)}">${grades[stats.level(p)]}</span>`
const compact=v=>Number(v.toFixed(4)).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:4})
function entryNote(k,value){
  const entry=stats.lowEntry(view.rows,k,value)
  if(!entry)return ''
  const range=`${entry.operator} ${compact(entry.threshold)}${k===2?'倍':k===3?'%':''}`
  const distanceUnit=k===2?'倍':'个百分点'
  const state=entry.active?(view.p[k]<10?'已在严重低估区':'已在低估区'):
    entry.distance===0?'当前在边界，需低于门槛':`距门槛 ${entry.direction} ${compact(entry.distance)}${distanceUnit}`
  return `<div class="entry-note" title="门槛 ${compact(entry.threshold)}${units[k]}。按本指数${view.label}计算，低估区间包含严重低估，对应估值分位低于30%。距离为指标值与门槛的差，不是指数需要涨跌的幅度。市盈率必须低于门槛才进入低估区。"><span class="entry-range">低估区间 ${range}</span><span class="entry-distance ${entry.active?'entered':''}">${state}</span></div>`
}
const setActive=(el,check)=>el.querySelectorAll('button').forEach(b=>{
  const flag=check(b)
  b.classList.toggle('active',flag)
  b.setAttribute('aria-pressed',flag)
})
let code=(location.hash.slice(1)==='000922'||new URLSearchParams(location.search).get('code')==='000922')?'000922':'H30269'
let {years,start,end}=stats.parseRange(location.search)
let dataset,rows,dist,chart,rank=false,lines=[5],tab='compare',q=70
let offline=false, view,initial=true
const rangeOptions=()=>({years,start,end})
function pageUrl(path='/',hash=''){
  const query=new URLSearchParams(stats.rangeQuery(rangeOptions()))
  query.set('code',code)
  return path+'?'+query.toString()+hash
}
const signed=v=>(v>0?'+':'')+fmt(v)
function selectLines(){
  return keys.filter(k=>lines.includes(k)&&(!rank||dist[k]))
}
function navigate(target){
  if(document.body.classList.contains('full'))$('expand').click()
  history.replaceState(null,'',pageUrl('/',target==='history'?'#history':'#'+code))
  if(target==='history')$('history').scrollIntoView({block:'start'})
  else window.scrollTo(0,0)
  syncNavigation()
}
function syncNavigation(){
  const inHistory=scrollY>5&&($('history').getBoundingClientRect().top<innerHeight*.45||scrollY+innerHeight>=document.documentElement.scrollHeight-3)
  for(const id of ['back','historyLink']){
    if(inHistory===(id==='historyLink'))$(id).setAttribute('aria-current','page')
    else $(id).removeAttribute('aria-current')
  }
}
$('back').onclick=e=>{e.preventDefault();navigate('back')}
$('historyLink').onclick=e=>{e.preventDefault();navigate('history')}
window.addEventListener('scroll',syncNavigation,{passive:true})
function spark(k){
  const series=view.rows.slice(-60).map(r=>r[k])
  const min=Math.min(...series),delta=Math.max(...series)-min||1
  const pts=series.map((v,i)=>`${i*98/(series.length-1||1)+1},${35-31*(v-min)/delta}`).join(' ')
  return `<svg class="spark" aria-hidden="true" viewBox="0 0 100 40" preserveAspectRatio="none">
    <defs><linearGradient id="fill${k}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".10"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
    <polygon points="1,40 ${pts} 99,40" fill="url(#fill${k})"/><polyline points="${pts}" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" fill="none"/></svg>`
}
// Each bar counts observed trading days in a spread interval, in percentage points.
function spreadDistribution({rows,r,d,type}){
  $('spread').hidden=type==='hold'
  if(type==='hold')return
  const values=rows.map(x=>x[5])
  const lo=Math.floor(Math.min(...values)), hi=Math.ceil(Math.max(...values))
  const span=hi-lo||1, bins=56
  const counts=Array(bins).fill(0)
  const index=x=>Math.min(bins-1,Math.floor((x-lo)/span*bins))
  for(const x of values)counts[index(x)]++
  const peak=Math.max(...counts)
  const percentage=x=>(x-lo)*100/span
  const current=r[5], med=d[5].at(50)
  const bars=counts.map((count,i)=>{
    const a=lo+span*i/bins,b=lo+span*(i+1)/bins
    return `<span class="bin${i===index(current)?' current':''}" title="${fmt(a)} 至 ${fmt(b)} 个百分点 · ${count} 个交易日"><i style="height:${100*count/peak}%"></i></span>`
  }).join('')
  const mark=percentage(current)
  const pos=Math.min(88,Math.max(12,mark))
  const hist=$('histogram')
  hist.setAttribute('aria-label',`${view.label}股息率差分布，每根柱子表示该范围内的交易日数量。期末 ${fmt(current)} 个百分点，中位数 ${fmt(med)} 个百分点。`)
  hist.innerHTML=`<div class="bars">${bars}</div>
    <div class="guide-line" style="left:${mark}%"></div><strong style="left:${pos}%">当前 ${fmt(current)}</strong>
    <div class="ticks"><span>${lo}</span><span>${lo+span*.25}</span><span>${lo+span*.5}</span><span>${lo+span*.75}</span><span>${lo+span}</span></div>`
}

function render(){
  const all=dataset.series[code]
  rows=stats.windowOf(all,years,start,end)
  if(!rows.length){years=10;start=end='';rows=stats.windowOf(all,10)}
  view=decisions.assess(dataset,code,offline,Date.now(),rangeOptions())
  const last=view.r,prev=all[all.findIndex(r=>r[0]===last[0])-1]
  history.replaceState(null,'',pageUrl('/',location.hash==='#history'?'#history':'#'+code))
  const change=prev?(last[1]/prev[1]-1)*100:null
  const notes=[]
  if(view.type==='hold') notes.push(offline?'连接中断，正在显示上次保存的数据':'数据待核实，点击收盘日期查看更新记录')
  if(view.smallSample) notes.push('所选区间不足60个交易日，样本较少，分位和判断仅供观察')
  if(view.historical) notes.push('历史回看，以下为所选区间末日的数据与判断，不是当前买入建议')
  if(view.historical&&offline) notes.push('连接中断，历史回看使用上次缓存')
  $('notice').textContent=notes.join(' · ')
  $('notice').hidden=!notes.length
  $('status').classList.toggle('old',view.type==='hold')
  $('verdict').textContent=view.title
  $('summary').textContent=view.summary
  $('help').href=pageUrl('/guide.html')
  $('decisionLabel').textContent=view.historical?'区间末日参考':'买入参考'
  $('valuationPeriod').textContent=view.label+'估值'
  $('spreadPeriod').textContent='股息率差的'+view.label+'分布'
  $('analysisScope').textContent=`${dateText(rows[0][0])} 至 ${dateText(last[0])} · ${rows.length}个交易日`+(view.historical?' · 历史回看':years!==0&&years<10?' · 建议结合近10年对照':' · 全页按此区间计算')
  $('reason').innerHTML=(view.type==='hold'?'更新记录':'查看判断依据')+icon('arrow')
  document.title=names[code]+' · 红利指数观察'
  $('code').textContent=code
  $('historyLink').href=pageUrl('/','#history')
  $('back').href=pageUrl('/','#'+code)
  $('close').textContent=number(last[1])+' 点'
  $('pointRank').textContent=percent(view.p[1])
  $('pointPeriod').textContent=view.label
  $('pointRanks').setAttribute('aria-label',`${names[code]}${view.label}点位分位 ${percent(view.p[1])}，查看两个指数的点位分位`)
  $('change').textContent=prev?signed(change)+'%':''
  $('change').className=change>0?'up':'down'
  $('date').textContent=dateText(last[0])+' 收盘'
  $('bond').textContent=val(8,last[8])
  spreadDistribution(view)
  $('csi').href='https://www.csindex.com.cn/zh-CN/indices/index-detail/'+code
  $('entryGuide').href=pageUrl('/guide.html','#standards')
  setActive($('indices'),b=>b.dataset.code===code)
  setActive($('ranges'),b=>+b.dataset.y===years)
  dist={}
  for(const k of [...core,6,7,1]) dist[k]=stats.distribution(rows,k)
  $('cards').innerHTML=core.map(k=>{
    const p=view.p[k]
    return `<div class="metric" style="--color:${colors[k]}">
      <div class="metric-label"><a href="${pageUrl('/guide.html','#m'+k)}" title="了解${labels[k]}">${labels[k]}${icon('info')}</a><a href="${pageUrl('/guide.html','#standards')}" title="查看${labels[k]}的估值分档标准">${badge(p)}</a></div>
      <button class="card" data-key="${k}" aria-label="查看${labels[k]}走势" title="查看${labels[k]}历史走势">
        <span class="reading-value">${fmt(last[k])}<small>${units[k]}</small></span>
        <span class="trace" title="最近 60 个交易日">${spark(k)}</span>
        <span class="position">${view.label}分位 <b>${fmt(p)}%</b></span>
      </button>
      ${entryNote(k,last[k])}
    </div>`
  }).join('')
  $('rangeText').textContent=`${dateText(rows[0][0])} 至 ${dateText(rows.at(-1)[0])} · ${rows.length} 个交易日`
  $('sample').textContent=dateText(rows[0][0])+' — '+dateText(rows.at(-1)[0])
  $('content').hidden=false
  if(!chart){
    chart=echarts.init($('chart'))
    new ResizeObserver(()=>{chart.resize();plot()}).observe($('chart'))
  }
  draw()
  table()
  if(initial&&location.hash==='#history')requestAnimationFrame(()=>navigate('history'))
  initial=false
}
function showLines(visible){
  $('lines').hidden=!visible
  $('chooseLines').setAttribute('aria-expanded',String(visible))
}
$('chooseLines').onclick=()=>showLines($('lines').hidden)
function draw(){
  setActive($('mode'),b=>rank===(b.dataset.mode==='rank'))
  const focused=$('lines').contains(document.activeElement)?document.activeElement.dataset.k:null
  $('lines').innerHTML=keys.filter(k=>!rank||dist[k]).map(k=>
    `<button style="--color:${colors[k]}" data-k="${k}"><i>${icon('check')}</i>${labels[k]}</button>`
  ).join('')
  setActive($('lines'),b=>lines.includes(+b.dataset.k))
  const chosen=selectLines()
  $('legend').innerHTML=chosen.map(k=>`<span style="--color:${colors[k]}">${labels[k]}</span>`).join('')
  if(focused)$('lines').querySelector(`[data-k="${focused}"]`)?.focus({preventScroll:true})
  for(const b of $('cards').querySelectorAll('button')) b.setAttribute('aria-pressed',String(chosen.includes(+b.dataset.key)))
  plot()
}
function plot(){
  const tiny=$('chart').clientWidth<560
  const selected=selectLines()
  const point=selected.includes(1),hasMain=selected.some(k=>k!==1)
  const dual=point&&hasMain&&!rank
  const solo=selected.length===1?selected[0]:null
  const median=dist[solo]&&!rank&&rows.length>1?dist[solo].at(50):null
  const rankHint=point?'点位分位只反映价格高低，不能判断估值贵贱':'估值分位越低，相对越便宜'
  $('axis').textContent=rank?rankHint:dual?'指数点位读右轴，其他指标读左轴':median!==null?'虚线为区间中位数 · '+val(solo,median):''
  $('chart').setAttribute('aria-label',selected.map(k=>labels[k]).join('、')+(rank?'历史分位':'')+'走势')
  const nonPoint=selected.filter(k=>k!==1)
  const suffix=nonPoint.length===1&&[3,7,8].includes(nonPoint[0])?'%':''
  const axes=[{type:'value',scale:true,position:'left',splitNumber:tiny?4:5,splitLine:{lineStyle:{type:[3,5],color:'#323234'}},
    min:rank?0:undefined,max:rank?100:undefined,axisLabel:{color:'#99999f',margin:12,fontSize:tiny?11:12,formatter:v=>(point&&!dual?v.toLocaleString('en-US'):v)+(rank?'%':suffix)}}]
  if(dual)axes.push({type:'value',position:'right',scale:true,alignTicks:true,splitLine:{show:false},axisLabel:{color:'#99999f',margin:10,fontSize:tiny?11:12}})
  const dates=rows.map(r=>dateText(r[0]))
  const count=Math.max(2,Math.min(9,Math.floor(($('chart').clientWidth-90)/95)))
  const spacing=Math.max(1,Math.ceil((rows.length-1)/count))
  const ticks=new Set()
  for(let i=0;i<rows.length;i+=spacing)if(i===0 || rows.length-i>spacing*.7)ticks.add(i)
  ticks.add(rows.length-1)
  chart.setOption({
    animation:false,color:selected.map(k=>colors[k]),
    grid:{left:1,right:3,top:16,bottom:4,containLabel:true},
    tooltip:{trigger:'axis',confine:true,transitionDuration:0,backgroundColor:'#262628',borderWidth:1,borderColor:'#414144',
      textStyle:{fontSize:13,color:'#fafafa'},axisPointer:{type:'line',lineStyle:{color:'#77777c',type:'dashed'}},
      formatter:items=>items.length?`<b>${items[0].name}</b>`+items.map(a=>{
        const k=selected[a.seriesIndex]
        return `<br>${a.marker} ${labels[k]}　<b>${rank?fmt(a.value)+'%':val(k,a.value)}</b>`
      }).join(''):''},
    xAxis:{type:'category',data:dates,boundaryGap:false,axisLine:{onZero:false,lineStyle:{color:'#353537'}},axisTick:{show:false},
      axisLabel:{margin:13,fontSize:tiny?10:12,color:'#99999f',interval:i=>ticks.has(i),hideOverlap:true,showMaxLabel:true,
      alignMinLabel:'left',alignMaxLabel:'right',formatter:d=>rows.length<65?d.slice(5):d.slice(0,7)}},
    yAxis:axes,
    series:selected.map(k=>({
      type:'line',name:labels[k],showSymbol:rows.length===1,symbol:'circle',symbolSize:6,
      data:rows.map(r=>rank?dist[k].rank(r[k]):r[k]),yAxisIndex:k===1&&dual?1:0,
      lineStyle:{width:selected.length===1?2:1.6,join:'round'},z:k===1?1:2,
      markLine:median!==null?{symbol:'none',silent:true,label:{show:false},lineStyle:{type:[6,6],color:'#adadaf',width:1},data:[{yAxis:median}]}:undefined,
      markPoint:{silent:true,symbol:'circle',symbolSize:tiny?7:9,
        itemStyle:{color:colors[k],borderWidth:5,borderColor:colors[k]+'38'},
        label:{show:false},data:[{coord:[dates.at(-1),rank?dist[k].current:rows.at(-1)[k]]}]},
      areaStyle:selected.length===1?{origin:'start',color:new echarts.graphic.LinearGradient(0,0,0,1,[{offset:0,color:colors[k]+'47'},{offset:1,color:colors[k]+'00'}])}:undefined
    }))
  },true)
}
function table(){
  const comparison=tab==='compare'
  document.querySelector('table').classList.toggle('comparison',comparison)
  $('reference').hidden=!comparison
  setActive(document.querySelector('.tabs'),b=>b.id===tab)
  const head=comparison?['指标','期末值','历史分位','中位数',q+'% 分位']:['交易日',...keys.map(k=>labels[k])]
  $('thead').innerHTML='<tr>'+head.map(t=>`<th>${t}</th>`).join('')+'</tr>'
  const values=comparison?[...core,7,6,1].map(k=>{
    const d=dist[k]
    const position=percent(d.current)+(k===1?'':' '+badge(d.current))
    return [labels[k],val(k,rows.at(-1)[k]),position,val(k,d.at(50)),val(k,d.at(q))]
  }):rows.slice(-10).reverse().map(r=>[dateText(r[0]),...keys.map(k=>val(k,r[k]))])
  $('tbody').innerHTML=values.map(r=>'<tr>'+r.map(x=>`<td>${String(x).replace("个百分点","<small>个百分点</small>")}</td>`).join('')+'</tr>').join('')
  $('note').textContent=dateText(rows[0][0])+' 至 '+dateText(rows.at(-1)[0])+' · '+rows.length+' 个交易日　'+(comparison?'点位分位只看价格高低。其余指标的分位越低，估值相对越便宜。股息率和两项利差按反向分位计算。':'显示所选区间最后 '+values.length+' 个交易日。导出文件包含所选区间全部记录。')
}
function download(){
  const header=['交易日',...keys.map(k=>labels[k]+'（'+units[k]+'）')]
  const data=rows.map(r=>[dateText(r[0]),...keys.map(k=>r[k])])
  const url=URL.createObjectURL(new Blob(['\uFEFF'+[header,...data].map(a=>a.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url
  a.download=names[code]+'_'+rows[0][0]+'_'+rows.at(-1)[0]+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function modal(title,html){
  $('dtitle').textContent=title
  $('detail').innerHTML=html
  $('dialog').showModal()
  $('dialog').scrollTop=0
}
$('pointRanks').insertAdjacentHTML('beforeend',icon('arrow'))
$('pointRanks').onclick=()=>{
  const codes=Object.keys(names)
  const headings=codes.map(c=>{
    const r=dataset.series[c].filter(r=>r[0]<=view.r[0]).at(-1)
    return `<th scope="col">${names[c]}<small>${r?dateText(r[0]):'无数据'}</small></th>`
  }).join('')
  const periods=[1,3,5,10,0,...(years===-1?[-1]:[])].map(y=>{
    const cells=codes.map(c=>{
      const available=dataset.series[c].filter(r=>r[0]<=view.r[0])
      const sample=available.length?stats.windowOf(available,y,y===-1?start:'',y===-1?end:''):[]
      return `<td>${sample.length?percent(stats.distribution(sample,1).current):'—'}</td>`
    }).join('')
    return `<tr${y===years?' class="selected-period"':''}><th scope="row">${stats.rangeLabel({years:y})}</th>${cells}</tr>`
  }).join('')
  const lower=view.rows.filter(r=>r[1]<view.r[1]).length
  modal('指数点位分位',`<table class="points"><thead><tr><th>区间</th>${headings}</tr></thead>
    <tbody>${periods}</tbody></table>
    <p>${view.label}共 ${view.rows.length.toLocaleString('en-US')} 个交易日，其中 ${lower.toLocaleString('en-US')} 天的收盘点位低于${names[code]}区间末日的 ${number(view.r[1])} 点，所以点位分位是 <strong>${percent(view.p[1])}</strong>。</p>
    <p>点位高，估值也可能便宜。如果企业盈利涨得比点位快，市盈率反而会下降。点位分位不参与买入判断。</p>
    <p class="hint">各区间均截至 ${dateText(view.r[0])}，不使用此日以后的数据。每个指数只和自己的历史收盘点位比较。<a href="${pageUrl('/guide.html','#price')}">了解计算方法</a></p>`)
}
function custom(){
  const all=dataset.series[code]
  const field=(id,label,r)=>`<label>${label}<input type="date" id="${id}" min="${dateText(all[0][0])}" max="${dateText(all.at(-1)[0])}" required value="${dateText(r[0])}"></label>`
  modal('自定义区间',`<form>${field('from','起始日期',rows[0])}${field('until','结束日期',rows.at(-1))}
  <span id="error" role="alert">只统计区间内有数据的交易日。</span><button>应用区间</button></form>`)
  $('detail').querySelector('form').onsubmit=e=>{
    e.preventDefault()
    const a=$('from').value.replaceAll('-',''),b=$('until').value.replaceAll('-','')
    if(!stats.windowOf(all,-1,a,b).length){
      $('error').textContent='该区间没有交易日，请调整起止日期。'
      return
    }
    years=-1;start=a;end=b
    $('dialog').close()
    render()
  }
}
function sources(){
  const [v,c,b]=dataset.dates[code].map(dateText)
  modal('更新记录',`<p>最近检查　${dataset.checked.slice(0,16).replace('T',' ')}（北京时间）</p>
  <p>当前分析　${view.label} · ${dateText(view.rows[0][0])} 至 ${dateText(view.r[0])}${view.historical?'（历史回看）':''}</p>
  <p>${names[code]} · 最新完整交易日　${dateText(dataset.series[code].at(-1)[0])}</p>
  <p>中证估值　${v}<br>中证收盘　${c}<br>中债国债　${b}</p>
  <p>${dataset.errors.length?'本次采集失败　'+dataset.errors.join('、'):'上次采集已完成'}。${dataset.gaps[code]?'发现缺口，请检查采集日志。':''}</p>
  <h3>数据如何保存</h3>
  <p>历史估值来自原工具的公开存档，早期数据未经逐日独立核验。日常更新直接读取中证指数和中债数据，每个交易日只使用同日齐全的记录。国债取中债国债收益率曲线的 10 年期。</p>
  <p>每天北京时间 21:37 在云端检查并保存数据，电脑关机也能运行。任务可能延后，上游数据未齐时保留上次记录。请以这里的检查时间和交易日期为准。</p>`)
}
$('reason').onclick=()=>{
  if(view.type==='hold')return sources()
  const {p,r,rows:history,d,pointText,shockTitle,shockSpread}=view
  const band=k=>grades[stats.level(p[k])]
  const cues=core.map(k=>`<div class="fact"><a href="${pageUrl('/guide.html','#m'+k)}">${labels[k]}</a><b>${val(k,r[k])}</b><span>${fmt(p[k])}%</span>${badge(p[k])}</div>`).join('')
  const dividendThreshold=stats.lowEntry(history,3,r[3]).threshold
  const distance=r[3]-dividendThreshold
  const spreadThreshold=stats.lowEntry(history,5,r[5]).threshold
  modal(names[code]+' · '+view.title,`<div class="reason">
    <p class="hint">${dateText(history[0][0])} 至 ${dateText(r[0])}　共 ${history.length} 个交易日</p>
    <h3>点位高，买入就贵吗？</h3>
    <p>${pointText} 按当前价格，市盈率2为 ${fmt(r[2])} 倍，属于${band(2)}区间。</p>
    <h3>这次判断看了什么？</h3>
    <p>${view.summary}</p>
    <div class="facts"><div class="fact hint"><span>指标</span><span>期末值</span><span>区间分位</span><span>估值</span></div>${cues}</div>
    <p>股息率2为 ${fmt(r[3])}%，减去国债收益率 ${fmt(r[8],4)}%，利差为 ${fmt(r[5],4)} 个百分点。按${view.label}样本计算，利差达到 ${compact(spreadThreshold)} 个百分点进入低估区间（含严重低估）。</p>
    <p>单看股息率2，进入低估区的门槛为 ${compact(dividendThreshold)}%，期末值${Math.abs(distance)<.00005?'等于门槛':(distance<0?'低于':'高于')+'门槛 '+compact(Math.abs(distance))+' 个百分点'}。</p>
    <figure class="distribution-detail">${$('spread').innerHTML.replace('id="histogram"','id="smallHistogram"').replace('id="spreadPeriod"','')}</figure>
    <div class="scenario"><b>如果国债收益率上升 0.5 个百分点</b>
      <p>假设点位、盈利、分红和历史分布不变，两项利差都会收窄。股息率差降至 ${fmt(shockSpread)} 个百分点，判断${shockTitle===view.title?'仍为':'变为'}「${shockTitle}」。这只是情景测算。</p>
    </div>
    <p class="hint">优先顺序参考葫芦军师的文章。买入条件由本看板制定，未考虑个人仓位、期限和现金需求。<a href="${pageUrl('/guide.html','#backtest')}">查看历史回测与定投对照</a></p>
    <a class="more" href="${pageUrl('/guide.html','#rules')}">查看完整判断规则 ${icon('arrow')}</a>
  </div>`)
}
$('dismiss').onclick=()=>$('dialog').close()
$('dialog').onclick=e=>{if(e.target!==$('dialog'))return
  const r=e.target.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('dialog').close()}
$('updates').onclick=$('sources').onclick=$('status').onclick=sources
$('phone').hidden=!['127.0.0.1','localhost'].includes(location.hostname)
$('phone').onclick=async()=>{
  try {
    const {url}=await (await fetch('/mobile')).json()
    if(!url)throw Error()
    modal('手机查看',`<p>让手机和这台 Mac 连接同一个 Wi-Fi，扫码打开看板。</p>
       <img alt="手机访问二维码" src="/qr.svg"><a href="${url}">${url}</a><p>需要保持 Mac 已登录且处于唤醒状态。网络地址变化后请重新扫码。</p>`)
  } catch {modal('手机查看','<p>当前网络没有可用的局域网地址，暂时无法生成二维码。</p><p>本地看板只允许私有网络访问。可以让手机和 Mac 连上同一个家庭 Wi-Fi 后再试。</p>')}
}
$('ranges').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.y==='-1')return custom()
  years=+b.dataset.y
  start=end=''
  render()
}
$('indices').onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.dataset.code===code||!dataset)return
  code=b.dataset.code
  history.replaceState(null,'',pageUrl('/','#'+code))
  if(years===-1&&!stats.windowOf(dataset.series[code],years,start,end).length){
    years=10;start=end=''
  }
  render()
}
$('mode').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  rank=b.dataset.mode==='rank'
  if(rank&&!lines.some(k=>dist[k]))lines.push(5)
  draw()
}
$('lines').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const k=+b.dataset.k
  const next=lines.includes(k)?lines.filter(i=>i!==k):[...lines,k]
  if(!next.some(i=>!rank||dist[i]))return
  lines=next
  draw()
}
$('cards').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const k=+b.dataset.key
  lines=[k]
  showLines(false)
  draw()
  if($('trend').getBoundingClientRect().top<0||$('trend').getBoundingClientRect().bottom>innerHeight)$('trend').scrollIntoView({block:'nearest',behavior:'smooth'})
}
$('expand').onclick=()=>{
  const full=document.body.classList.toggle('full')
  $('expand').innerHTML=icon(full?'shrink':'expand')
  $('expand').setAttribute('aria-label',full?'退出放大':'放大图表')
}
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('full'))$('expand').click()
})
for(const id of ['compare','recent'])$(id).onclick=()=>{tab=id;table()}
for(let i=0;i<=100;i+=10)$('q').add(new Option(i+'%',i,false,i===70))
$('q').onchange=()=>{q=+$('q').value;table()}
$('export').onclick=download
async function refresh(){
  try{
    const r=await fetch('/snapshot.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(20000)})
    if(!r.ok)throw Error()
    const snap=await r.json()
    if(!offline&&dataset?.checked===snap.checked&&view?.type===decisions.assess(snap,code,false,Date.now(),rangeOptions())?.type)return
    dataset=snap
    offline=false
    try{localStorage.setItem('dividend-data',JSON.stringify(dataset))}catch{}
  }catch{
    offline=true
    try{dataset=dataset||JSON.parse(localStorage.getItem('dividend-data'))}catch{}
    if(!dataset){
      $('notice').innerHTML='数据暂时无法读取。<button id="retry">重新加载</button>'
      $('retry').onclick=refresh
      return
    }
  }
  render()
}
refresh()
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
setInterval(()=>{if(!document.hidden)refresh()},5*60*1000)
