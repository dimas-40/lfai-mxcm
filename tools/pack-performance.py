from pathlib import Path as P
"""Run python3 tools/pack-performance.py <alignment-directory> on the corresponding Korean MFA JSON files."""
import json,hashlib,sys
root=P(__file__).resolve().parents[1]/'studio'
lines=json.loads((root/'lines.js').read_text().split('=',1)[1])
if len(sys.argv)!=2:
 raise SystemExit(__doc__)
h={};out={}
for f in sorted(P(sys.argv[1]).glob('*.json')):
 k=f.stem; d=json.loads(f.read_text());fs=d['tiers']['phones']['entries'];t=[]
 for a,b,p in fs:
  if not p or p=='spn':raise ValueError(f'{k} has an unaligned phone at {a}')
  p=p.replace('ː','')
  c={'ɐ':'a','ʌ':'e','ɛ':'E','e':'E','o':'o','u':'u','ɨ':'z','i':'i','w':'w','j':'y','ɰ':'y'}.get(p)
  if not c:
   if p[0] in 'mbp':c='m' if p[0]=='m' else 'p'
   elif p.startswith(('tɕ','dʑ','s','ɕ')):c='s'
   elif p[0] in 'ɲɾɭʎndt':c='l'
   elif p[0] in 'ckɟŋɡ':c='k'
   else:c='h'
  t.append([c,round(100*a),round(100*b)])
 out[k]=t
 f=root/'voice'/(k+'.mp3')
 h[k]=hashlib.sha256(f.read_bytes()).hexdigest()
 print(k,round(d['end'],2),sum(c in 'mp' for c,a,b in t),' '.join(c+str(a)+'-'+str(b) for c,a,b in t if b-a>25))
if set(out)!=set(lines):raise ValueError('Expected one aligned file for every broadcast line')
(root/'phone-times.js').write_text('// MC Max v58 audio. Tuples are [visual class, start, end] in 10 ms ticks.\nexport const phones={\n'+',\n'.join(' '+k+':'+json.dumps(t,separators=(',',':')) for k,t in out.items())+'\n}\n')
(root.parent/'tools/voice-sha256.json').write_text(json.dumps(h,indent=2)+'\n')
