"""Restore saved inputs into disposable build folders. Run from repository root."""
from pathlib import Path
import shutil,json
root=Path(__file__).resolve().parent
def copy(src,dest):
 dest.parent.mkdir(parents=True,exist_ok=True)
 shutil.copy2(src,dest)
for name in ['screen.png','plot.png','facts.json']:
 copy(root/'inputs/gallery'/name,root/'showcase-v01/build/works'/name)
copy(root/'inputs/gallery/stack.png',root/'showcase-v01/build/stack.png')
for name in ['metal.png','sprout.png']:
 copy(root/'inputs/film'/name,root/'film-v01/build'/name)
for name in ['music.wav','foley.wav','verb.wav','mix.wav']:
 copy(root/'inputs/film'/name,root/'film-v01/build'/name)
copy(root/'inputs/record/mob.png',root/'record-refresh/build/mob.png')
for p in (root.parent/'展示素材/04-界面截图').glob('*.png'):
 copy(p,root/'record-refresh/build/screens'/p.name)
# Caption artwork is rendered by Chrome so no local font files need shipping.
print('Saved inputs restored. To edit current gallery, run npm run design:gallery.')
