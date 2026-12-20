"""Verify the saved production files against the committed manifest."""
import hashlib,json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/'design/manifest.json').read_text())
for name,entry in manifest['files'].items():
 p=root/name
 assert p.is_file(),name+' missing'
 assert p.stat().st_size==entry['bytes'],name+' size differs'
 assert hashlib.sha256(p.read_bytes()).hexdigest()==entry['sha256'],name+' hash differs'
print('Verified',len(manifest['files']),'production files')
