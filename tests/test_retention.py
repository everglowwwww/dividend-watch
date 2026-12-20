"""Check preservation across upstream rolling windows, duplicate runs and an outage."""
import contextlib,io,json,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import collect

class RetentionTests(unittest.TestCase):
 def test_window_advance_and_bond_outage(self):
  archive=json.loads((ROOT/'data/daily.json').read_text())
  latest={c:list(sorted(rows.items()))[-21:] for c,rows in archive.items()}
  fail=False
  def fetch(url,args,parse):
   if url==collect.BOND:
    if fail:raise RuntimeError('simulated outage')
    return {d:r[7] for d,r in window['H30269'].items()}
   if url==collect.LEVEL:return {d:r[0] for d,r in window[args['indexCode']].items()}
   code=next(c for c in collect.CODES if c in url)
   return {d:[r[5],r[1],r[6],r[2]] for d,r in window[code].items()}
  def run():
   with contextlib.redirect_stdout(io.StringIO()),patch.object(collect,'fetch',fetch):collect.main()
   return json.loads(Path('data/daily.json').read_text()),json.loads(Path('data/status.json').read_text())
  with tempfile.TemporaryDirectory() as temp,contextlib.chdir(temp):
   window={c:dict(rows[:-1]) for c,rows in latest.items()}
   first,state=run();self.assertTrue(state['ok']);self.assertTrue(all(len(rows)==20 for rows in first.values()))
   window={c:dict(rows[1:]) for c,rows in latest.items()}
   second,state=run();self.assertTrue(state['ok']);self.assertTrue(all(len(rows)==21 for rows in second.values()))
   self.assertTrue(all(first[c].items()<=rows.items() for c,rows in second.items()))
   self.assertEqual(run()[0],second)
   fail=True;bad,state=run();self.assertEqual(bad,second);self.assertFalse(state['ok']);self.assertIn('bond',state['errors'])
if __name__=='__main__':unittest.main()
