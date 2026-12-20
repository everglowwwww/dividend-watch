"""Three exploded layers from the approved four-leaf medal."""
from pathlib import Path
import sys
cwd=Path(__file__).resolve().parent
src=(cwd.parent/'keyframes'/'medal.py').read_text()
sys.argv=['film','--','1736','22']
for a,b in [
('5.14','5.24'),('(-.203,.224,.0)','(0,1.21,0)'),('(-.57,-.6,.075)','(-1.153,0,.0)'),
('[0,-.351,-.702,-1.053]','[0,-1.16,-2.32]'),('if i<3:ring','if i<2:ring'),
('b.ops.render.render(write_still=True)',"s.render.filepath=str(cwd/'build/stack.png')\nb.ops.render.render(write_still=True)")]:
 assert a in src
 src=src.replace(a,b)
exec(src)
