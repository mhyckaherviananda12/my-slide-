import sys,glob,subprocess,os,zipfile,re
from pptx import Presentation
import xml.dom.minidom
bad=0
for f in sorted(glob.glob('/tmp/rt/out/*.pptx')):
    msg=[]
    try:
        z=zipfile.ZipFile(f); 
        for n in z.namelist():
            if n.endswith('.xml') or n.endswith('.rels'):
                xml.dom.minidom.parseString(z.read(n))
        # setiap target relasi internal ada
        names=set(z.namelist())
        for n in z.namelist():
            if n.endswith('.rels'):
                base=os.path.dirname(os.path.dirname(n))
                for m in re.finditer(r'<Relationship [^>]*>',z.read(n).decode('utf8')):
                    t=re.search(r'Target="([^"]+)"',m.group(0)).group(1)
                    if 'TargetMode="External"' in m.group(0): continue
                    p=os.path.normpath(os.path.join(base,t)).lstrip('/') if not t.startswith('/') else t.lstrip('/')
                    if p not in names: msg.append('rel hilang '+n+' -> '+t)
        pr=Presentation(f); ns=len(pr.slides)
        for s in pr.slides:
            for sh in s.shapes: _=sh.shape_type
    except Exception as e:
        msg.append('python-pptx '+repr(e)[:120]); ns=-1
    print(os.path.basename(f), 'slide', ns, 'OK' if not msg else msg[:3]); bad+=bool(msg)
print('BAD',bad)
