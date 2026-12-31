"""Run inside the unpacked nn-project folder with the path to the parent HTML."""
import sys, mmap, json, hashlib, base64
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def save(entry,payload):
    dest=root/entry["path"]
    assert root in dest.resolve().parents
    assert hashlib.sha256(payload).hexdigest()==entry["sha256"], dest
    dest.parent.mkdir(parents=True,exist_ok=True)
    if dest.exists():
        if dest.read_bytes()!=payload:raise FileExistsError(str(dest))
    else:
        with dest.open("xb") as fp: fp.write(payload)
index=json.loads((root/'tools/index19.json').read_text())
with open(sys.argv[1],'rb') as fd, mmap.mmap(fd.fileno(),0,access=mmap.ACCESS_READ) as page:
    def recover(marker,after=0):
        start=page.find(marker,after)
        assert start>=0,marker
        return start+len(marker)
    pos=recover(b'<script type="application/zip" id="nn-project">')
    pack=base64.b64decode(page[pos:page.find(b'<',pos)])
    archive=root/'source19.zip'
    if not archive.exists():archive.write_bytes(pack)
    else:assert archive.read_bytes()==pack
    for entry in index['media']:
        pos=recover(b'data:image/'+(b'png' if entry['path'].endswith('png') else b'jpeg')+b';base64,',pos)
        end=page.find(b'"',pos)
        save(entry,base64.b64decode(page[pos:end],validate=True));pos=end
    for i,entry in enumerate(index['music'],1):
        pos=recover(f'<script type="audio/mpeg" id="nn-suite-{i}">'.encode(),pos)
        end=page.find(b'</script>',pos)
        save(entry,base64.b64decode(page[pos:end],validate=True));pos=end
    for entry in index['streams']:
        payload=bytearray()
        for seq in range(entry['chunks']):
            marker='<script type="application/octet-stream" data-set="{}" data-channel="{}" data-n="{}">'.format(entry['id'],entry['key'],seq)
            pos=recover(marker.encode(),pos);end=page.find(b'</script>',pos)
            payload.extend(base64.b64decode(page[pos:end],validate=True));pos=end
        save(entry,payload)
print('Verified and restored',len(index['media'])+len(index['streams'])+len(index['music']),'assets')
