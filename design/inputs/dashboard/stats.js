// Row order: date, close, PE2, D/P2, earnings spread, dividend spread, PE1, D/P1, 10Y.
const stats = (() => {
  const reversed = k => [3,4,5,7].includes(k)
  function windowOf(data, years, start='', end='') {
    const last = data.at(-1)[0]
    if (years > 0) start = String(+last.slice(0,4)-years)+last.slice(4)
    return data.filter(([d]) => (!start || d >= start) && (!end || d <= end))
  }
  function distribution(rows,k) {
    const values = rows.map(r=>r[k]).filter(Number.isFinite).sort((a,b)=>a-b)
    const rank = x => {
      if(!Number.isFinite(x) || !values.length) return null
      let a=0, b=values.length
      while(a<b) {
        const m=(a+b)>>1
        // For closes, report the share strictly below x ("高于 ... 的交易日").
        if(k===1 ? values[m]<x : values[m]<=x) a=m+1
        else b=m
      }
      const p=Math.round(a/values.length*10000)
      return (reversed(k)?10000-p:p)/100
    }
    const at = q => {
      const p=(reversed(k)?100-q:q)/100*(values.length-1)
      const i=Math.floor(p)
      return values[i]+(values[Math.ceil(p)]-values[i])*(p-i)
    }
    return {rank, at, current:rank(rows.at(-1)[k])}
  }
  const level = p=>p<10?0:p<30?1:p<=70?2:p<=90?3:4
  // Invert the same empirical ranks used by the dashboard, including ties and rounding.
  function bands(rows,k) {
    const d=distribution(rows,k)
    const values=[...new Set(rows.map(r=>r[k]).filter(Number.isFinite))].sort((a,b)=>a-b)
    if(!values.length)return []
    const result=[]
    let previous=reversed(k)?4:0, lower=null
    for(const value of values){
      const next=level(d.rank(value))
      if(next!==previous){
        result.push({level:previous,min:lower,max:value})
        lower=value
        previous=next
      }
    }
    result.push({level:previous,min:lower,max:null})
    return result
  }
  function lowEntry(rows,k,value) {
    const intervals=bands(rows,k), reverse=reversed(k)
    const threshold=intervals.find(s=>reverse?s.level<2:s.level>=2)?.min
    if(!Number.isFinite(threshold))return null
    return {threshold,operator:reverse?'≥':'<',direction:reverse?'↑':'↓',
      active:level(distribution(rows,k).rank(value))<2,
      distance:Math.max(0,reverse?threshold-value:value-threshold)}
  }
  const rangeLabel=({years=10}={})=>years===-1?'自定义区间':years===0?'全部历史':`近${years}年`
  function parseRange(search){
    const q=new URLSearchParams(search), years=Number(q.get('range')??10)
    const start=q.get('start')||'',end=q.get('end')||''
    if(![-1,0,1,3,5,10].includes(years))return {years:10,start:'',end:''}
    if(years===-1&&(!/^\d{8}$/.test(start)||!/^\d{8}$/.test(end)||start>end))return {years:10,start:'',end:''}
    return {years,start:years===-1?start:'',end:years===-1?end:''}
  }
  function rangeQuery({years=10,start='',end=''}={}){
    const q=new URLSearchParams()
    if(years!==10)q.set('range',years)
    if(years===-1){q.set('start',start);q.set('end',end)}
    return q.toString()
  }
  return {windowOf,distribution,level,bands,lowEntry,rangeLabel,parseRange,rangeQuery}
})()
if(typeof module!=='undefined') module.exports=stats
