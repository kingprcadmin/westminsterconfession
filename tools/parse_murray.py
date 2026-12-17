import sys, re, json
from bs4 import BeautifulSoup, NavigableString, Tag
s=BeautifulSoup(open(sys.argv[1]).read(),'html.parser'); OUT=sys.argv[2]
m=s.find('main')
def esc(t): return t.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
def inline(node, heads):
    out=''
    for ch in node.children:
        if isinstance(ch,NavigableString): out+=esc(re.sub(r'\s+',' ',str(ch).replace('​','').replace('\xa0',' ')))
        elif ch.name=='br': out+='<br>'
        elif isinstance(ch,Tag):
            st=(ch.get('style') or '').replace(' ','')
            if re.search(r'font-size:2[4-9]px',st):
                heads.append(ch.get_text(' ',strip=True)); continue
            inner=inline(ch,heads)
            if ch.name in('em','i') or 'font-style:italic' in st: inner=f'<em>{inner}</em>' if inner.strip() else inner
            if ch.name in('strong','b') or 'font-weight:bold' in st: inner=f'<strong>{inner}</strong>' if inner.strip() else inner
            out+=inner
    return out
def tidy(h):
    h=re.sub(r'\s*<br>\s*','<br>',h).strip(); h=re.sub(r'^(<br>)+|(<br>)+$','',h)
    h=re.sub(r'</(em|strong)><\1>','',h); h=re.sub(r'\s+([;,.:)])',r'\1',h); h=re.sub(r'\(\s+','(',h)
    return re.sub(r' {2,}',' ',h).strip()
sections=[{'id':'introduction','heading':'Introduction','paragraphs':[]}]
cur=sections[0]; listn=0
for p in m.find_all('p'):
    if not p.get_text(strip=True).strip('​'): continue
    heads=[]; html=tidy(inline(p,heads))
    li=p.find_parent('li')
    for h in heads:
        cur={'id':re.sub(r'[^a-z0-9]+','-',h.lower()).strip('-'),'heading':h,'paragraphs':[]}; sections.append(cur)
    txt=re.sub(r'<[^>]+>','',html)
    mm=re.match(r'^(<strong>)?(I{1,3})\.(</strong>)?\s*(.*?\d[\d:, ]*(?:;\s*[^.<]*?\d[\d:, ]*)*)\.\s+(.*)$',html) if cur['id'].startswith('the-scripture') or cur['id'].startswith('scripture') or (len(sections)>1 and sections[1]['heading']=='The Scripture Evidence' and not cur['heading'].startswith('General')) else None
    if mm:
        head=f"The Scripture Evidence \u2014 {mm.group(2)}. {re.sub(r'<[^>]+>','',mm.group(4)).strip()}"
        cur={'id':'evidence-'+mm.group(2).lower(),'heading':head,'paragraphs':[]}; sections.append(cur)
        html=mm.group(5)
    if txt.startswith('On the basis of these studies'):
        cur={'id':'conclusions-submitted','heading':'Conclusions Submitted to the Assembly','paragraphs':[]}; sections.append(cur)
    if li is not None:
        listn+=1; html=f'{listn}. '+html

    elif listn and cur['id']=='recommendations':
        pass
    if html: cur['paragraphs'].append(html)
sections=[x for x in sections if x['paragraphs']]
# first para: drop link wrapper text already plain; title
doc={'id':'murray-minority-report','title':'Minority Report of the Committee on Song in the Public Worship of God',
 'author':'John Murray and William Young','presented':'Fourteenth General Assembly of the Orthodox Presbyterian Church (1947)',
 'source':'https://www.presbyterianreformed.org/opc-minority-report','sections':sections,'footnotes':[]}
json.dump(doc,open(OUT,'w'),ensure_ascii=False,indent=1)
for x in sections: print(x['id'],'|',x['heading'][:70],'|',len(x['paragraphs']))
print('total',sum(len(x['paragraphs']) for x in sections))
