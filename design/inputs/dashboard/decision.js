// Assess the last complete observation inside the selected analysis window.
const decisions = (() => {
  const calc=typeof module==='undefined'?stats:require('./stats.js')
  const pct=p=>p.toFixed(2)+'%'
  function choose(p,dividendSpread,earningsSpread){
    if(dividendSpread<=0 || earningsSpread<=0)
      return ['avoid','暂不建议买入','至少一项收益率没有超过十年期国债收益率，暂时看不到足够的相对优势。']
    if(p[5]>70)
      return ['avoid','暂不建议买入','股息率差处于历史偏贵区间。相对国债，股息率优势偏小。']
    if(p[3]>70||p[4]>70||p[2]>70){
      const names=[['股息率',3],['盈利收益率差',4],['市盈率',2]].filter(([,k])=>p[k]>70).map(([name])=>name)
      return ['wait','先观望，暂不加仓',names.join('、')+'显示估值偏高。等这些指标回到合理区间，再考虑增加投入。']
    }
    if(p[5]<30 && (p[3]<30||p[4]<30)){
      const other=p[3]<30?'股息率本身':'盈利收益率差'
      return ['buy','可考虑分批买入','股息率差和'+other+'都进入低估区间。'+
        (p[3]>=30?'股息率本身仍在合理区间，国债利率回升可能削弱这一优势。':'如果分红能够维持，当前价格有一定吸引力。仍需留意企业减派股息的风险。')]
    }
    return ['regular','维持定投，暂不加仓',p[5]<30?
      '股息率差进入低估区间，但股息率和盈利收益率差都还在合理区间。只有一项指标支持加仓，可以再等等。':
      '股息率差仍在合理区间。已有定投可按计划继续，新增资金可等待相对国债的优势更明显。']
  }
  function assess(snap,code,offline=false,now=Date.now(),range={years:10}){
    const all=snap.series[code],rows=calc.windowOf(all,range.years??10,range.start,range.end),r=rows.at(-1)
    if(!r)return null
    const historical=r[0]<all.at(-1)[0],label=calc.rangeLabel(range)
    const d={}, p={}
    for(const k of [1,2,3,4,5,8]){
      d[k]=calc.distribution(rows,k)
      p[k]=d[k].current
    }
    const day=r[0]
    const age=now-Date.UTC(+day.slice(0,4),+day.slice(4,6)-1,+day.slice(6),7)
    const since=now-Date.parse(snap.checked)
    let reason=''
    if(!historical&&(offline||snap.errors.length)) reason='暂时无法确认最新数据，以下仅展示上次保存的记录。'
    else if(!historical&&(!Number.isFinite(since)||since>30*3600000||age>4*86400000||age<0||since< -300000)) reason='数据可能滞后或设备时间异常，请查看更新记录。'
    else if(!historical&&(snap.gaps[code]||snap.dates[code].slice(0,2).some(x=>x!==day))) reason='部分交易日的数据尚未齐全，待估值、点位和国债数据对齐后再判断。'
    else if(rows.length<2||rows.some(row=>row.length!==9||!row.slice(1).every(Number.isFinite)||row[2]<=0))
      reason='有效样本不足或数据异常，暂时无法比较所选区间估值。'
    const [type,title,base]=reason?['hold','暂缓判断',reason]:choose(p,r[5],r[4])
    let summary=base
    if(type==='buy' && p[3]>=30 && p[8]<10){
      summary=`两项利差都在低估区。股息率 ${pct(r[3])} 仍属合理，优势主要来自较低的国债利率。若利率回升，买入吸引力会减弱。`
    }else if(type==='regular' && p[5]<30){
      summary=`股息率比国债收益率高 ${r[5].toFixed(2)} 个百分点。但股息率本身和盈利收益率差都在合理区，暂时缺少加仓依据。`
    }
    // Stress only the current bond yield. Leave historical sample and rank thresholds unchanged.
    const shocked=[...r]
    for(const k of [4,5]) shocked[k]=Math.round((r[k]-.5)*10000)/10000
    const sp={...p,4:d[4].rank(shocked[4]),5:d[5].rank(shocked[5])}
    const shockTitle=reason?'暂缓判断':choose(sp,shocked[5],shocked[4])[1]
    const pointText=p[1]===null?'点位数据不足。':`收盘点位高于${label}样本中 ${pct(p[1])} 的交易日。点位只反映价格走势，企业盈利和分红也会变化。`
    return {rows,r,p,d,type,title,summary,pointText,shockTitle,shockSpread:shocked[5],historical,label,range,smallSample:rows.length<60}
  }
  return {assess,choose}
})()
if(typeof module!=='undefined') module.exports=decisions
