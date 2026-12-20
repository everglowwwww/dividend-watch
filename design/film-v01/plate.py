# Bake a front-on material layer from the original parametric medal.
from pathlib import Path
import bpy as b,sys
here=Path(__file__).resolve().parent
src=(here.parent/'keyframes'/'medal.py').read_text()
sys.argv=['plate','--','2560','16']
exec(src.split('b.ops.render.render(')[0])
s.render.filepath=str(here/'build'/'metal.png')
# Take the camera normal along the axis, leaving the soft boxes fixed in the original studio.
cam.location=parent.matrix_basis @ Vector((0,0,16))
cam.rotation_euler=parent.rotation_euler
cam.data.ortho_scale=4.1
for ob in parent.children:
    if ob.name.startswith('Leaf'):ob.hide_render=True
b.ops.render.render(write_still=True)
for ob in parent.children:ob.hide_render=not ob.name.startswith('Leaf')
s.render.filepath=str(here/'build'/'sprout.png')
s.cycles.samples=10
b.ops.render.render(write_still=True)
