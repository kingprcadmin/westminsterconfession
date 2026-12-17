import json, re, sys
sys.path.insert(0, '/private/tmp/claude-501/s/180369013105/scratchpad/scripts')
from books import BOOKS, SINGLE_CHAPTER
S='/private/tmp/claude-501/s/180369013105/scratchpad/'
kjv=json.loads(open(S+'src/kjv/en_kjv.json',encoding='utf-8-sig').read())
def clean(v): return re.sub(r'\s+([?;:!,.])', r'\1', v).strip()
NAMES=[(n.upper().replace(' ',''), i) for i,(n,_,_) in enumerate(BOOKS)]
def book(abbr):
    k=abbr.upper().replace(' ','').replace('.','')
    k={'JN':'JOHN','JAS':'JAMES','JUDE':'JUDE','PHILEM':'PHILEMON','SONG':'SONGOFSOLOMON','EZEK':'EZEKIEL','JUDG':'JUDGES'}.get(k,k)
    for n,i in NAMES:
        if n==k: return i
    for n,i in NAMES:
        if n.startswith(k): return i
    raise ValueError(abbr)
txt=open(S+'src/sc1648/sc1648.txt').read().split('\n')
# collect Q blocks: "N. question" then "A." then answer line(s) then refs line
qs={}; i=0
while i < len(txt):
    m=re.match(r'^(\d+)\. (.+)$', txt[i].strip())
    if m and i+1<len(txt) and txt[i+1].strip()=='A.':
        n=int(m.group(1)); j=i+2; block=[]
        while j<len(txt) and txt[j].strip() not in ('Q.','Back to Top') and not txt[j].strip().startswith('Pick up'):
            if txt[j].strip(): block.append(txt[j].strip())
            j+=1
        qs[n]=block[-1]; i=j
    else: i+=1
assert sorted(qs)==list(range(1,108)), [x for x in range(1,108) if x not in qs]
BK=r'((?:[123] ?)?[A-Z][a-z]+\.?)'
def parse(refs):
    out=[]; cur=None
    refs=re.sub(r',\s*(?=(?:[123] ?)?[A-Z])', '; ', refs)
    refs=re.sub(r'\b(\d+)\.(\d+)', r'\1:\2', refs)
    for part in re.split(r';|\bwith\b|\band\b|\bcompared\b', refs.rstrip('.')):
        part=part.strip().rstrip('.')
        if not part: continue
        m=re.match(BK+r'\s*(.*)$', part)
        if m and re.match(r'[A-Z1-3]', part) and not re.match(r'^\d+:', part):
            cur=book(m.group(1)); rest=m.group(2)
        else:
            rest=part
        if cur is None: raise ValueError(part)
        name,ab,_=BOOKS[cur]
        if rest.endswith(' title'):
            ch=int(rest.split()[0]); out.append({'label':f"{ab} {ch}",'ref':f"{name} {ch}",'note':'(title: A Psalm or Song for the sabbath day)' if ch==92 else '(title)','verses':[]}); continue
        if ':' in rest:
            ch,vs=rest.split(':',1); ch=int(ch)
            vv=[]
            for seg in vs.split(','):
                seg=seg.strip()
                if not seg: continue
                a,_,b=seg.partition('-'); vv+=list(range(int(a),int(b or a)+1))
            label=f"{ab} {ch}:{vs.replace(' ','').replace(',',', ')}"
        elif name in SINGLE_CHAPTER:
            ch=1; vv=[int(x) for x in rest.split('-')]; vv=list(range(vv[0],vv[-1]+1)); label=f"{ab} {rest}"
        else:
            ch=int(rest); vv=list(range(1,len(kjv[cur]['chapters'][ch-1])+1)); label=f"{ab} {ch}"
        chap=kjv[cur]['chapters'][ch-1]
        verses=[{'v':v,'t':clean(chap[v-1])} for v in vv if v<=len(chap)]
        assert len(verses)==len(vv), (refs, part)
        out.append({'label':label,'ref':label.replace(ab,name,1),'verses':verses})
    return out
notes={}; bad=0
for n,r in qs.items():
    try: notes[n]={'refs':parse(r)}
    except Exception as e: bad+=1; print('BAD', n, r, '->', repr(e))
if bad: sys.exit(1)
old=json.load(open(S+'data/sc.json'))
for q in old['questions']:
    q['q']=re.sub(r'\{\{fn:\d+\}\}','',q['q']).strip()
    q['a']=re.sub(r'\{\{fn:\d+\}\}','',q['a']).strip()+'{{fn:%d}}'%q['n']
old['notes']={str(k):v for k,v in notes.items()}
old['proofs']='1648'
json.dump(old, open(S+'data/sc.json','w'), ensure_ascii=False, separators=(',',':'))
print('ok', sum(len(v['refs']) for v in notes.values()), 'refs')
print(notes[1]); print(notes[99]['refs'][1]['label'], notes[4]['refs'][7]['label'], notes[101]['refs'][2]['label'], len(notes[101]['refs'][2]['verses']))
