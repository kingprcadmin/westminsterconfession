import sys, re, json
from bs4 import BeautifulSoup, NavigableString, Tag
SRC, OUT = sys.argv[1], sys.argv[2]
DOCS = [
 ('directory-publick-worship','The Directory for the Publick Worship of God','directory-for-the-publick-worship-of-god'),
 ('directory-family-worship','The Directory for Family-Worship','directory-for-family-worship'),
 ('form-of-government','The Form of Presbyterial Church-Government','form-of-presbyterial-church-government'),
 ('sum-of-saving-knowledge','The Sum of Saving Knowledge','the-sum-of-saving-knowledge'),
]
def ws(t): return re.sub(r'\s+',' ',t.replace('\xa0',' '))
def inline(node):
    out=''
    for ch in node.children:
        if isinstance(ch,NavigableString):
            out+=ws(str(ch)).replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
        elif isinstance(ch,Tag):
            if ch.name in('script','style'): continue
            inner=inline(ch)
            if ch.name in('em','i'): out+=f'<em>{inner}</em>' if inner.strip() else inner
            elif ch.name in('strong','b'): out+=f'<strong>{inner}</strong>' if inner.strip() else inner
            elif ch.name=='sup': out+=f'<sup>{inner}</sup>'
            elif ch.name=='br': out+='<br>'
            else: out+=inner
    return out
def tidy(h):
    h=re.sub(r'\s*<br>\s*','<br>',h).strip()
    h=re.sub(r'^(<br>)+|(<br>)+$','',h)
    h=re.sub(r'<(em|strong)>(\s*)</\1>',r'\2',h)
    h=re.sub(r'</(em|strong)><\1>','',h)
    return re.sub(r' {2,}',' ',h).strip()
def slug(t):
    s=re.sub(r'[^a-z0-9]+','-',t.lower()).strip('-')
    return s[:60].strip('-') or 'section'
SKIP=re.compile(r'^(back to (the )?top\.?|contents:?|\.)$',re.I)
ACT=re.compile(r'^(ASSEMBLY AT|CHARLES I\.|ACT |AT EDINBURGH|THE GENERAL ASSEMBLY)',re.I)
summary={}
for did,title,page in DOCS:
    s=BeautifulSoup(open(f'{SRC}/{page}.html').read(),'html.parser')
    c=s.select_one('.main-content')
    for bad in c.select('script,style,form,iframe,.sharing,.sharedaddy,#comments,.comments-area,nav,table'): bad.decompose()
    sections=[]; cur=None; parent_h2=None; in_toc=False
    def new(h):
        nonlocal_cur=None
        sec={'id':'','heading':h,'paragraphs':[]}; sections.append(sec); return sec
    for el in c.find_all(['h1','h2','h3','h4','h5','p','li','blockquote']):
        if el.find_parent(['li','blockquote']) and el.name in ('p',): 
            if el.find_parent('li'): continue
        if el.name=='blockquote' : continue  # its <p> children are visited
        txt=ws(el.get_text(' ')).strip()
        if el.name.startswith('h'):
            if not txt: continue
            if re.match(r'^contents:?$',txt,re.I): in_toc=True; continue
            in_toc=False
            if did=='sum-of-saving-knowledge' and el.name=='h2': parent_h2=txt
            h=txt
            if did=='sum-of-saving-knowledge' and el.name=='h3' and re.match(r'^Section \d',txt) and parent_h2:
                h=f'{parent_h2.rstrip(".:")} — {txt}'
            if did=='directory-family-worship' and re.fullmatch(r'[IVX]+\.',txt): h=txt
            if txt=='The End': continue
            cur=new(h); continue
        if in_toc:
            if el.name=='li' or (el.find('a') and len(ws(el.find('a').get_text()).strip())>=len(txt)-2): continue
            in_toc=False
        if el.name=='li' and el.find_parent('ol') and all(li.find('a') for li in el.find_parent('ol').find_all('li')): continue
        if not txt or SKIP.match(txt): continue
        html=tidy(inline(el))
        if not html: continue
        if el.name=='li': html='• '+html
        if cur is None or (ACT.match(txt) and len(txt)<120 and (cur is None or not sections or sections[-1]['heading'].upper().startswith(('ACT','ASSEMBLY','CHARLES','DIRECTIONS')) or len(sections)<=2) and not any(s_['heading']=='THE PREFACE.' for s_ in sections)):
            if cur is None or cur['paragraphs']:
                cur=new(txt if len(txt)<120 else 'Act'); 
                if len(txt)<120: continue
        cur['paragraphs'].append(html)
    sections=[x for x in sections if x['paragraphs']]
    seen={}
    for x in sections:
        b=slug(x['heading']); seen[b]=seen.get(b,0)+1
        x['id']=b if seen[b]==1 else f'{b}-{seen[b]}'
    doc={'id':did,'title':title,'source':f'https://thewestminsterstandard.org/{page}/','sections':sections}
    json.dump(doc,open(f'{OUT}/{did}.json','w'),ensure_ascii=False,indent=1)
    print(f'== {did}: {len(sections)} sections, {sum(len(x["paragraphs"]) for x in sections)} paragraphs')
    for x in sections: print(f'   {x["id"]} | {x["heading"][:70]} | {len(x["paragraphs"])}')
