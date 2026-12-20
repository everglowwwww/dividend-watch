import copy,json,sys,unittest
from datetime import datetime,timedelta
from pathlib import Path
from unittest.mock import patch
from zoneinfo import ZoneInfo
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from trading_calendar import expected_day,parse,CACHE
from watch import inspect,fetch_json,main
CN=ZoneInfo('Asia/Shanghai')
class MonitorTests(unittest.TestCase):
 def setUp(self):
  self.now=datetime(2026,12,20,16,0,tzinfo=CN)
  self.snap={'checked':self.now.isoformat(),'errors':[],'series':{c:[['20261218',1]] for c in ['H30269','000922']}}
  self.health={'checked':self.now.isoformat(),'ok':True,'total':{c:1 for c in self.snap['series']},'last':{c:'20261218' for c in self.snap['series']}}
 def test_current_weekend(self):self.assertEqual(inspect(self.health,self.snap,self.now,'20261218'),[])
 def test_heartbeat_stops(self):
  self.health['checked']=(self.now-timedelta(hours=31)).isoformat();self.snap['checked']=self.health['checked']
  self.assertTrue(any('30小时' in x for x in inspect(self.health,self.snap,self.now,'20261218')))
 def test_fresh_check_stale_data(self):self.assertEqual(len(inspect(self.health,self.snap,self.now,'20261221')),2)
 def test_partial_failure(self):
  self.snap['errors']=['bond'];self.assertTrue(inspect(self.health,self.snap,self.now,'20261218'))
 def test_publish_old_version(self):
  self.snap['checked']='2026-12-19T20:00:00+08:00';self.assertTrue(inspect(self.health,self.snap,self.now,'20261218'))
 def test_count_mismatch(self):
  self.health['total']['H30269']=2;self.assertTrue(inspect(self.health,self.snap,self.now,'20261218'))
 def test_trading_days_and_deadline(self):
  for stamp,expected in [('2026-12-20T16:00:00','20261218'),('2026-12-21T22:59:00','20261218'),('2026-12-21T23:00:00','20261221'),('2026-02-23T23:30:00','20260213'),('2026-02-24T23:30:00','20260224'),('2026-10-07T23:30:00','20260930'),('2026-10-10T23:30:00','20261009')]:
   self.assertEqual(expected_day(datetime.fromisoformat(stamp).replace(tzinfo=CN)),expected)
 def test_unknown_calendar_raises(self):
  with patch('trading_calendar.requests.get',side_effect=RuntimeError('unavailable')):
   with self.assertRaises(RuntimeError):expected_day(self.now,{})
 def test_bad_calendar_rejected(self):
  with self.assertRaises(ValueError):parse('<h2>2027年休市安排</h2><table></table>'.encode())
 def test_web_request_retries(self):
  import requests
  with patch('watch.requests.get',side_effect=requests.Timeout),patch('watch.time.sleep'):
   with self.assertRaises(RuntimeError):fetch_json('https://example.test')
 def test_alert_exercise(self):
  with patch.dict('os.environ',{'TEST_ALERT':'true'}),patch('watch.fetch_json') as read,patch('builtins.print'):
   self.assertEqual(main(),1);read.assert_not_called()
if __name__=='__main__':unittest.main()
