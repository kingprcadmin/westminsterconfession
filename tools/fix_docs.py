import json, sys
D=sys.argv[1]
def load(f): return json.load(open(f'{D}/{f}.json'))
def save(f,d): json.dump(d,open(f'{D}/{f}.json','w'),ensure_ascii=False,indent=1)
def sec(id,h,ps): return {'id':id,'heading':h,'paragraphs':ps}
# Publick Worship
d=load('directory-publick-worship'); S=d['sections']
assert S[0]['heading']=='Act' and S[1]['heading'].startswith('CHARLES') and S[2]['heading'].startswith('AT EDINBURGH')
ga=S[2]['paragraphs']; i=next(k for k,p in enumerate(ga) if p.startswith('ASSEMBLY AT EDINBURGH'))
parl=['CHARLES I. Parl. 3. Sess. 5.']+S[1]['paragraphs']+['AT EDINBURGH, February 6, 1645.']+ga[:i]
d['sections']=[sec('act-of-parliament','Act of Parliament, February 6, 1645',parl),
               sec('act-of-assembly','Act of the General Assembly, February 3, 1645',ga[i:])]+S[3:]
for s in d['sections']:
    s['paragraphs']=[p for p in s['paragraphs'] if p.strip() not in('.','')]
save('directory-publick-worship',d)
# Family Worship
d=load('directory-family-worship'); S=d['sections']; p=S[0]['paragraphs']
d['sections']=[sec('act-of-assembly','Act of the General Assembly, August 24, 1647',['ASSEMBLY AT EDINBURGH, August 24, 1647, Sess. 10.',p[0]]),
               sec('directions','Directions of the General Assembly concerning Secret and Private Worship',p[1:])]+S[1:]
save('directory-family-worship',d)
# Form of Government
d=load('form-of-government'); S=d['sections']
S[0]['id']='act-of-assembly'; S[0]['heading']='Act of the General Assembly, February 10, 1645'
save('form-of-government',d)
# Sum
d=load('sum-of-saving-knowledge'); S=d['sections']
S[0]['id']='contents'; S[0]['heading']='The Contents'
S[1]['heading']='Preface (later editorial introduction)'; S[1]['editorial']=True
save('sum-of-saving-knowledge',d)
for f in ['directory-publick-worship','directory-family-worship','form-of-government','sum-of-saving-knowledge']:
    d=load(f); print(f,len(d['sections']),sum(len(s['paragraphs']) for s in d['sections']),[s['id'] for s in d['sections']][:3])
