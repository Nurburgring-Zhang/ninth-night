"""Check each raw actor capture once, including runs split by floor.
Example: python tests/check-cast.py /path/to/fullcast /path/to/floor9
Default test resolution 384x288. Override W and H to match the capture.
"""
import os,sys,hashlib
from pathlib import Path
import collections
sizes=int(os.getenv('W',384))*int(os.getenv('H',288))
poses=['guard','runner','heavy','boss']
unique=set()
for level in range(1,10):
    for kind in poses:
        for pose in 'abcdefg':
            name=f'{kind}{level}-{pose}.rgba'
            candidates=[Path(d)/name for d in sys.argv[1:] if (Path(d)/name).is_file()]
            assert len(candidates)==1,name
            data=candidates[0].read_bytes()
            assert len(data)==sizes*4
            digest=hashlib.sha256(data).hexdigest()
            assert digest not in unique, name
            unique.add(digest)
            assert len(set(data[0::64]))>24,name
            print(name,digest)
print('Rendered unique views',len(unique))
