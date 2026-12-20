"""Save same-date observations only, preserving all previously archived dates."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timedelta
from pathlib import Path
import hashlib,json,os
from source import CN,CODES,CSI,LEVEL,BOND,valuations,levels,treasury,fetch

def main():
    dest=Path('data/daily.json')
    dest.parent.mkdir(exist_ok=True)
    data=json.loads(dest.read_text()) if dest.exists() else {c:{} for c in CODES}
    before={c:len(data[c]) for c in CODES}
    today=datetime.now(CN).date()
    start=today-timedelta(days=61)
    jobs={'bond':(BOND,dict(startDate=str(start),endDate=str(today),gjqx="0",qxId="ycqx",locale="cn_ZH"),lambda b:treasury(b,start,today))}
    for c in CODES:
        jobs[c+'-valuation']=(CSI.format(c),{},lambda b,c=c:valuations(b,c,start,today))
        jobs[c+'-price']=(LEVEL,dict(indexCode=c,startDate=start.strftime('%Y%m%d'),endDate=today.strftime('%Y%m%d')),lambda b,c=c:levels(b,c,start,today))
    values,summary,fail={},{},[]
    with ThreadPoolExecutor(max_workers=5) as pool:
        todo={k:pool.submit(fetch,*job) for k,job in jobs.items()}
        for name,job in todo.items():
            try:
                result=job.result()
                values[name]=result
                summary[name]={'count':len(result),'latest':max(result)}
                print(name,summary[name],flush=True)
            except Exception as e:
                print(name,type(e).__name__,str(e)[:230],flush=True)
                fail.append(name)
    for c in CODES:
        v,p,b=[values.get(k,{}) for k in (c+'-valuation',c+'-price','bond')]
        common=sorted(v.keys() & p.keys() & b.keys())
        if not common:
            fail.append(c+' no joined dates')
            continue
        for d in common:
            pe1,pe2,dy1,dy2=v[d]
            data[c][d]=[p[d],pe2,dy2,round(100/pe2-b[d],4),round(dy2-b[d],4),pe1,dy1,b[d]]
        if max(v)!=max(p) or common[-1]!=max(v) or set(v)-set(common):
            fail.append(c+' pending dates')
        if before[c] and any(day not in data[c] for day in p if min(data[c])<=day<=max(data[c])):
            fail.append(c+' gap')
    text=json.dumps(data,sort_keys=True,allow_nan=False,indent=1)+'\n'
    dest.write_text(text)
    dates={c:[summary.get(c+'-valuation',{}).get('latest'),summary.get(c+'-price',{}).get('latest'),summary.get('bond',{}).get('latest')] for c in CODES}
    gaps={c:sum(1 for day in values.get(c+'-price',{}) if min(data[c],default='99999999')<=day<=max(data[c],default='0') and day not in data[c]) for c in CODES}
    state=dict(checked=datetime.now(CN).isoformat(timespec='seconds'),run=os.getenv('GITHUB_RUN_ID','local'),dates=dates,gaps=gaps,
        trigger=os.getenv('GITHUB_EVENT_NAME','local'),sources=summary,errors=fail,ok=not fail,
        prior=before,total={c:len(data[c]) for c in CODES},last={c:max(data[c],default=None) for c in CODES},
        sha256=hashlib.sha256(text.encode()).hexdigest())
    Path('data/status.json').write_text(json.dumps(state,indent=2)+'\n')
    print(state)
if __name__=='__main__':main()
