"""Read-only check of the public site, successful refresh and expected trading date."""
from datetime import datetime,timedelta
import json,os,time
from zoneinfo import ZoneInfo
import requests
from trading_calendar import expected_day

CODES=('H30269','000922')
CN=ZoneInfo('Asia/Shanghai')

def inspect(health,snapshot,now,expected):
    errors=[]
    checked=datetime.fromisoformat(health['checked'])
    if checked.tzinfo is None:raise ValueError('Missing check timezone')
    age=now-checked
    if age>timedelta(hours=30):errors.append('网站超过30小时没有刷新，最近检查 '+health['checked'])
    if age<timedelta(minutes=-5):errors.append('检查时间超前，请核对时间')
    if not health.get('ok') or snapshot.get('errors'):errors.append('官网采集或数据校验未通过')
    if snapshot['checked']!=health['checked']:errors.append('网站数据与状态文件版本不一致')
    for code in CODES:
        rows=snapshot['series'][code]
        latest=rows[-1][0]
        if latest<expected:errors.append(code+' 数据落后，应至少到 '+expected+'，实际 '+latest)
        if latest>now.strftime('%Y%m%d'):errors.append(code+' 出现未来日期')
        if health['last'][code]!=latest or health['total'][code]!=len(rows):errors.append(code+' 记录数量或日期不一致')
    return errors

def fetch_json(url):
    for attempt in range(3):
        try:
            r=requests.get(url,params={'monitor':str(time.time_ns())},headers={'Cache-Control':'no-cache'},timeout=(8,20))
            r.raise_for_status();return r.json()
        except (requests.RequestException,ValueError):
            if attempt==2:raise RuntimeError('网站无法访问或数据无法解析') from None
            time.sleep(2*(attempt+1))

def main():
    if os.getenv('TEST_ALERT','false').lower()=='true':
        print('::error::【测试提醒】这是红利指数观察失败通知演练，正式采集与网站均未修改。')
        return 1
    slug=os.environ.get('HERENOW_SITE_SLUG','')
    if not slug or any(c not in 'abcdefghijklmnopqrstuvwxyz0123456789-' for c in slug):raise ValueError('Missing or invalid site slug')
    base='https://'+slug+'.here.now/'
    for attempt in range(3):
        health=fetch_json(base+'health.json');snapshot=fetch_json(base+'snapshot.json')
        if health.get('checked')==snapshot.get('checked'):break
        if attempt<2:time.sleep(3)
    now=datetime.now(CN);expected=expected_day(now)
    errors=inspect(health,snapshot,now,expected)
    report={'checked':now.isoformat(timespec='seconds'),'site':base,'expectedDate':expected,'websiteChecked':health['checked'],'last':health['last'],'errors':errors,'ok':not errors}
    print(json.dumps(report,ensure_ascii=False,indent=2))
    if path:=os.getenv('GITHUB_STEP_SUMMARY'):
        with open(path,'a') as f:
            f.write('## 红利指数观察更新检查\n\n'+('正常' if not errors else '发现异常')+'\n\n')
            f.write('网站最近刷新 '+health['checked']+'\n\n应至少更新到 '+expected+'\n\n')
            for err in errors:f.write('- '+err+'\n')
    for err in errors:print('::error::'+err)
    return 1 if errors else 0

if __name__=='__main__':
    try:raise SystemExit(main())
    except Exception as err:
        print('::error::红利指数观察巡检失败 '+type(err).__name__+': '+str(err)[:180])
        raise SystemExit(1) from None
