import sys, re, json
from bs4 import BeautifulSoup, NavigableString, Tag
SRC = sys.argv[1]; OUT = sys.argv[2]
VC = [6,12,8,8,12,10,17,9,20,18,7,8,6,7,5,11,15,50,14,9,13,31,6,10,22,12,14,9,11,12,24,11,22,22,28,12,40,22,13,17,13,11,5,26,17,11,9,14,20,23,19,9,6,7,23,13,11,11,17,12,8,12,11,10,13,20,7,35,36,5,24,20,28,23,10,12,20,72,13,19,16,8,18,12,13,17,7,18,52,17,16,15,5,23,11,13,12,9,9,5,8,28,22,35,45,48,43,13,31,7,10,10,9,8,18,19,2,29,176,7,8,9,4,8,5,6,5,6,8,8,3,18,3,3,21,26,9,8,24,13,10,7,12,15,21,10,20,14,9,6]
assert len(VC)==150 and sum(VC)==2461
def clean(t):
    t = t.replace('\xa0',' ')
    return re.sub(r'\s+',' ',t).strip()
def stanza_lines(p):
    """return list of (verse_or_None, text) lines"""
    lines=[[None,'']]
    def walk(node):
        for ch in node.children:
            if isinstance(ch, NavigableString):
                lines[-1][1]+=str(ch)
            elif ch.name=='br':
                lines.append([None,''])
            elif ch.name=='sup' or (ch.name in('strong','b') and ch.find('sup') and re.fullmatch(r'\s*\d+\s*', ch.get_text())):
                t=ch.get_text().strip()
                if re.fullmatch(r'\d+',t):
                    if clean(lines[-1][1]):  # marker mid-line: start new logical marker anyway
                        lines.append([int(t),''])
                    else: lines[-1][0]=int(t)
                else: lines[-1][1]+=ch.get_text()
            else:
                walk(ch)
    walk(p)
    return [(v,clean(t)) for v,t in lines if clean(t) or v]
LABEL_RE=re.compile(r'(first|second|another|version|metre|meter|\b[CLS]\.\s?M\.|\bP\.\s?M)',re.I)
HEB=re.compile(r'^(ALEPH|BETH|GIMEL|DALETH|HE|VAU|ZAIN|CHETH|TETH|JOD|CAPH|LAMED|MEM|NUN|SAMECH|AIN|PE|TZADDI|KOPH|RESH|SCHIN|TAU)\b',re.I)
result=[]; problems=[]
for n in range(1,151):
    s=BeautifulSoup(open(f'{SRC}/{n}.html').read(),'html.parser')
    m=s.select_one('.main-content')
    # tab labels
    tabnames=[clean(a.get_text()) for a in m.select('.wpb_tabs_nav a')]
    versions=[]; cur=None; pending_label=None; section=None
    for el in m.find_all(['p','h1','h2','h3','h4','h5','h6','div']):
        if el.name=='div':
            if 'wpb_tab' in (el.get('class') or []) and el.get('id','').startswith('tab-'):
                pending_label=clean(el['id'][4:].replace('-',' ')).title()
            continue
        txt=clean(el.get_text(' '))
        if el.find('br') and (el.find('sup') or (cur and cur['verses']) or re.match(r'\s*1\s+[A-Z]', el.get_text())):
            ls=stanza_lines(el)
            if not ls: continue
            nl=[]
            for v,t in ls:
                mm=re.match(r'^(\d{1,3})\s*([A-Z\u2018\u201c\'"(].*)$',t) if v is None else None
                if mm: v,t=int(mm.group(1)),mm.group(2)
                nl.append((v,t))
            ls=nl
            first_v = next((v for v,_ in ls if v), None)
            if first_v==1 and (cur is None or cur['_last']>=1) :
                cur={'label':pending_label or '','meter':'','verses':[],'_last':0}
                versions.append(cur); pending_label=None
            if cur is None: continue
            for v,t in ls:
                if v:
                    cur['verses'].append({'n':v,'lines':[]}); cur['_last']=v
                    if section and n==119: cur['verses'][-1]['section']=section
                if t and cur['verses']: cur['verses'][-1]['lines'].append(t)
            cur.setdefault('stanzas',[]).append([[v,t] for v,t in ls if t])
        elif txt and len(txt)<80 and n==119 and HEB.match(txt):
            section=txt.split()[0].upper().strip(',.')
        elif txt and len(txt)<60 and LABEL_RE.search(txt) and not el.find('br'):
            pending_label=txt
    # manual fix: site omits the '22' marker in Ps 18 (1650 text: v.22 begins 'His judgments were before me')
    if n==18:
        for v in versions:
            for i,x in enumerate(v['verses']):
                if x['n']==21 and len(x['lines'])==4 and (i+1==len(v['verses']) or v['verses'][i+1]['n']==23):
                    v['verses'][i:i+1]=[{'n':21,'lines':x['lines'][:2]},{'n':22,'lines':x['lines'][2:]}]; break
    # dedupe identical versions (desktop/mobile duplicates)
    uniq=[]
    def k1(v): return re.sub(r'[^a-z]','',v['verses'][0]['lines'][0].lower()) if v['verses'] and v['verses'][0]['lines'] else ''
    for v in versions:
        dup=[u for u in uniq if k1(u)==k1(v)]
        if dup:
            u=dup[0]
            if len(v['verses'])>len(u['verses']): uniq[uniq.index(u)]=v | {'label':u['label'] or v['label']}
            continue
        uniq.append(v)
    for i,v in enumerate(uniq):
        del v['_last']
        lab=v['label']
        mm=re.search(r'\(([^)]*)\)',lab)
        if mm: v['meter']=mm.group(1); v['label']=lab=clean(lab[:mm.start()])

        if len(uniq)>1 and not lab:
            v['label']=(tabnames[i] if i<len(tabnames) else ('First Version' if i==0 else 'Another of the same'))
        if len(uniq)==1: v['label']=''
        if v['label']=='Another of the same': v['label']='Second Version'
        last=v['verses'][-1]['n'] if v['verses'] else 0
        nums=[x['n'] for x in v['verses']]
        if last!=VC[n-1] or nums!=list(range(1,last+1)):
            problems.append((n,i,last,VC[n-1], [a for a,b in zip(nums,range(1,999)) if a!=b][:3]))
        for x in v['verses']:
            if not x['lines']: problems.append((n,i,'empty verse',x['n']))
    if not uniq: problems.append((n,'NO VERSIONS'))
    result.append({'number':n,'versions':uniq})
json.dump(result,open(OUT,'w'),ensure_ascii=False,indent=1)
print('psalms',len(result),'versions',sum(len(p['versions']) for p in result),'verses',sum(len(v['verses']) for p in result for v in p['versions']))
print('multi',[(p['number'],[v['label'] for v in p['versions']]) for p in result if len(p['versions'])>1])
print('problems',len(problems)); [print(' ',x) for x in problems[:60]]
