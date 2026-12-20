"""SSE holiday calendar for freshness checks. Fail explicitly if a year is unknown."""
from datetime import date,timedelta
from pathlib import Path
import json,re,requests
from lxml import html

SOURCE='https://www.sse.com.cn/disclosure/dealinstruc/closed/'
CACHE=Path(__file__).resolve().parents[1]/'data/trading-calendar.json'
NAMES={'元旦','春节','清明','劳动','端午','中秋','国庆'}

def parse(raw):
    doc=html.fromstring(raw.decode('utf-8'))
    years=re.findall(r'(20\d{2})年休市安排',doc.text_content())
    if not years:raise ValueError('Trading calendar year missing')
    year=int(years[0]);found=set();ranges=[]
    for row in doc.xpath('//table//tr'):
        cells=row.xpath('./td')
        if len(cells)<2:continue
        names={n for n in NAMES if n in cells[0].text_content()}
        if not names:continue
        text=re.sub(r'\s+','',cells[1].text_content()).split('休市')[0]
        m=re.search(r'(\d+)月(\d+)日(?:（[^）]*）)?(?:至(?:(\d+)月)?(\d+)日)?',text)
        if not m:raise ValueError('Trading calendar format changed')
        a=date(year,int(m[1]),int(m[2]));b=date(year,int(m[3] or m[1]),int(m[4])) if m[4] else a
        if not 0<=(b-a).days<=20:raise ValueError('Invalid holiday range')
        ranges.append([a.isoformat(),b.isoformat()]);found|=names
    if found!=NAMES:raise ValueError('Trading calendar incomplete')
    return str(year),{'source':SOURCE,'closures':ranges}

def expected_day(now,calendar=None):
    data=calendar if calendar is not None else json.loads(CACHE.read_text())
    day=now.date() if now.hour>=23 else now.date()-timedelta(days=1)
    def closed(d):
        if d.weekday()>=5:return True
        if str(d.year) not in data:
            r=requests.get(SOURCE,timeout=(8,20));r.raise_for_status()
            year,entry=parse(r.content);data[year]=entry
        if str(d.year) not in data:raise ValueError('Trading calendar does not cover '+str(d.year))
        return any(date.fromisoformat(a)<=d<=date.fromisoformat(b) for a,b in data[str(d.year)]['closures'])
    for _ in range(40):
        if not closed(day):return day.strftime('%Y%m%d')
        day-=timedelta(days=1)
    raise ValueError('No trading day found')
