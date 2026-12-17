import json, re, sys
sys.path.insert(0, '/private/tmp/claude-501/s/180369013105/scratchpad/scripts')
from books import BOOKS
D='/private/tmp/claude-501/s/180369013105/scratchpad/data/'
NAMES=[n.upper().replace(' ','') for n,_,_ in BOOKS]
def isbook(b):
    k=b.upper().replace(' ','').replace('.','')
    if k in ('CHAP','VER','SEE','PSAL'): return k=='PSAL'
    return len(k.lstrip('123'))>=2 and any(n.startswith(k) for n in NAMES)
RV={'i':1,'v':5,'x':10,'l':50,'c':100}
def rom(s):
    t=0
    for i,c in enumerate(s):
        v=RV[c]; t += -v if i+1<len(s) and RV[s[i+1]]>v else v
    return t
BK=r"((?:[123] ?|I{1,3} )?[A-Z][a-z]+\.?)"
def fix(html):
    n=0
    def r1(m):
        nonlocal n
        if not isbook(m.group(1)): return m.group(0)
        n+=1
        return f"{m.group(1)} {rom(m.group(2))}:{m.group(3)}"
    html=re.sub(BK+r" ([ivxlc]+)\.\s?(\d+)", r1, html)
    def r2(m):
        nonlocal n
        if not isbook(m.group(1)): return m.group(0)
        n+=1
        return f"{m.group(1)} {m.group(2)}:{m.group(3)}"
    html=re.sub(BK+r" (\d+)\.(\d+)", r2, html)
    def r3(m):
        nonlocal n
        n+=1; return f"{rom(m.group(1))}:{m.group(2)}"
    html=re.sub(r"(?<=[\s;,(])([ivxlc]+)\.\s?(\d+)", r3, html)
    return html, n
for f in ['form-of-government','sum-of-saving-knowledge','directory-publick-worship','directory-family-worship']:
    d=json.load(open(D+f+'.json')); tot=0
    for s in d['sections']:
        out=[]
        for p in s['paragraphs']:
            p2,k=fix(p); tot+=k; out.append(p2)
        s['paragraphs']=out
    json.dump(d, open(D+f+'.json','w'), ensure_ascii=False, indent=1)
    print(f, tot)
