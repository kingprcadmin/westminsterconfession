import json, sys, re
sys.path.insert(0, '/private/tmp/claude-501/s/180369013105/scratchpad/scripts')
from harmony_core import ROWS
D='/private/tmp/claude-501/s/180369013105/scratchpad/data/'
DPW='directory-publick-worship'
# other-document links per row id
REL = {
 'chief-end': {'ssk':['the-sum-of-saving-knowledge-is-this']},
 'scr-canon': {'dpw':['of-publick-reading-of-the-holy-scriptures']},
 'scr-text': {'dpw':['of-publick-reading-of-the-holy-scriptures'], 'dfw':['iii']},
 'scr-sufficiency': {'dpw':['the-preface']},
 'decree': {'ssk':['head-i']},
 'predestination': {'ssk':['head-ii']},
 'creation-man': {'ssk':['head-i']},
 'fall': {'ssk':['head-i']},
 'original-sin': {'ssk':['head-i']},
 'misery': {'ssk':['head-i']},
 'covenant-works': {'ssk':['head-i']},
 'covenant-grace': {'ssk':['head-ii']},
 'covenant-admin': {'ssk':['head-ii']},
 'mediator': {'ssk':['head-ii'], 'fpcg':['the-preface']},
 'incarnation': {'ssk':['head-ii']},
 'satisfaction': {'ssk':['head-ii']},
 'application': {'ssk':['head-iv']},
 'calling': {'ssk':['head-iv','warrants-to-believe-section-1']},
 'justification': {'ssk':['head-iv']},
 'adoption': {'ssk':['head-iv']},
 'sanctification': {'ssk':['head-iv','the-practical-use-of-saving-knowledge']},
 'faith': {'ssk':['warrants-to-believe-section-1','warrants-to-believe-section-2','warrants-to-believe-section-3','warrants-to-believe-section-4']},
 'repentance': {'ssk':['the-practical-use-of-saving-knowledge'], 'dpw':['concerning-publick-solemn-fasting']},
 'good-works': {'ssk':['the-evidences-of-true-faith-section-4']},
 'perseverance': {'ssk':['head-iv']},
 'assurance': {'ssk':['the-evidences-of-true-faith-section-1','the-evidences-of-true-faith-section-2','the-evidences-of-true-faith-section-3','the-evidences-of-true-faith-section-4'], 'dfw':['xiii']},
 'law': {'ssk':['the-evidences-of-true-faith-section-1']},
 'cmd-2': {'dpw':['touching-days-and-places-for-publick-worship']},
 'cmd-4': {'dpw':['of-the-sanctification-of-the-lord-s-day'], 'dfw':['viii']},
 'cmd-5': {'dfw':['iv','v']},
 'cmd-7': {'dpw':['the-solemnization-of-marriage']},
 'worship': {'dpw':['the-preface','of-the-assembling-of-the-congregation-and-their-behaviour-in'], 'dfw':['vi','vii']},
 'prayer': {'dpw':['of-publick-prayer-before-the-sermon','of-prayer-after-sermon'], 'dfw':['i','ix','x'], 'ssk':['head-iii']},
 'ordinances': {'dpw':['of-the-preaching-of-the-word','of-singing-of-psalms','concerning-publick-solemn-fasting','concerning-the-observation-of-days-of-publick-thanksgiving','touching-days-and-places-for-publick-worship'], 'dfw':['ii','xi'], 'fpcg':['of-the-ordinances-in-a-particular-congregation'], 'ssk':['head-iii']},
 'sabbath': {'dpw':['of-the-sanctification-of-the-lord-s-day'], 'dfw':['viii']},
 'lords-prayer': {'dpw':['of-prayer-after-sermon']},
 'marriage': {'dpw':['the-solemnization-of-marriage']},
 'church': {'fpcg':['of-the-church','of-particular-congregations'], 'ssk':['head-iii']},
 'officers': {'fpcg':['of-the-officers-of-the-church','pastors','other-church-governors','deacons','of-the-officers-of-a-particular-congregation']},
 'communion': {'dfw':['xii','xiii','xiv']},
 'sacraments': {'dpw':['of-the-administration-of-the-sacraments'], 'ssk':['head-iii']},
 'baptism': {'dpw':['of-the-administration-of-the-sacraments']},
 'supper': {'dpw':['of-the-celebration-of-the-communion-or-sacrament-of-the-lord']},
 'censures': {'fpcg':['of-the-power-in-common-of-all-these-assemblies','of-congregational-assemblies-that-is-the-meeting-of-the-ruli']},
 'synods': {'fpcg':['of-church-government-and-the-several-sorts-of-assemblies-for','of-classical-assemblies','of-synodical-assemblies']},
 'ordination': {'fpcg':['of-ordination-of-ministers','touching-the-doctrine-of-ordination','touching-the-power-of-ordination','concerning-the-doctrinal-part-of-ordination-of-ministers','the-directory-for-the-ordination-of-ministers']},
 'death': {'dpw':['concerning-visitation-of-the-sick','concerning-burial-of-the-dead']},
}
# rows only in the full harmony (no Confession/Catechism text)
EXTRA = [
 ('XXV. Of the Church', 'officers', 'The officers of the church', 'church'),
 ('XXXI. Of Synods and Councils', 'ordination', 'The ordination of ministers', 'synods'),
]
PS = {
 'chief-end':[(73,24,28),(16,5,11)], 'scr-nature':[(19,1,6)], 'scr-canon':[(19,7,11)], 'scr-authority':[(119,89,96)],
 'scr-sufficiency':[(119,105,112)], 'scr-text':[(119,129,136)], 'god':[(90,1,4),(139,1,12)], 'trinity':[(110,1,4),(2,7,7)],
 'decree':[(33,8,11)], 'predestination':[(65,1,4)], 'creation':[(104,1,9),(148,1,6)], 'creation-man':[(8,1,9)],
 'providence':[(104,24,30),(145,14,16)], 'providence-sin':[(46,1,11),(76,10,10)], 'fall':[(14,1,3)], 'original-sin':[(51,1,6)],
 'misery':[(90,7,12)], 'covenant-works':[(130,1,4)], 'covenant-grace':[(89,1,4),(103,17,18)], 'covenant-admin':[(105,7,11)],
 'mediator':[(110,1,7),(2,6,12)], 'incarnation':[(40,6,10)], 'anointing':[(45,1,7)],
 'humiliation':[(22,1,18),(16,8,11),(24,7,10)], 'satisfaction':[(69,4,9)], 'application':[(110,3,3)],
 'free-will':[(51,10,13)], 'calling':[(65,4,4),(110,1,3)], 'calling-others':[(22,27,31)], 'justification':[(32,1,5),(130,3,8)],
 'adoption':[(103,8,14)], 'sanctification':[(119,9,16),(1,1,6)], 'faith':[(62,1,8)], 'repentance':[(51,1,13),(130,1,8)],
 'good-works':[(15,1,5),(112,1,9)], 'perseverance':[(89,28,37),(125,1,2)], 'assurance':[(42,1,11),(77,1,12),(23,1,6)],
 'law':[(19,7,14),(147,19,20)], 'law-use':[(119,33,40)], 'decalogue':[(119,89,96)], 'cmd-1':[(81,8,10)], 'cmd-2':[(115,1,8)],
 'cmd-3':[(99,1,3)], 'cmd-4':[(92,1,5),(118,22,24)], 'cmd-5':[(127,1,5)], 'cmd-6':[(82,1,4)], 'cmd-7':[(101,1,7)],
 'cmd-8':[(37,21,26)], 'cmd-9':[(15,1,3),(120,1,4)], 'cmd-10':[(131,1,3)], 'sin-degrees':[(19,12,14)],
 'liberty':[(119,41,48)], 'worship':[(95,1,7),(100,1,5)], 'prayer':[(65,1,2),(141,1,2)], 'ordinances':[(84,1,12),(122,1,9)],
 'sabbath':[(92,1,15)], 'lords-prayer':[(67,1,7),(145,10,13)], 'oaths':[(116,12,19),(15,4,4)], 'magistrate':[(72,1,8),(82,1,8)],
 'marriage':[(128,1,6)], 'church':[(87,1,7),(48,1,3)], 'officers':[(132,9,16)], 'communion':[(133,1,3),(122,6,9)],
 'sacraments':[(111,4,9)], 'baptism':[(103,17,18),(51,7,7)], 'supper':[(23,1,6),(22,26,26)], 'censures':[(141,5,5),(101,5,8)],
 'synods':[(122,3,5)], 'ordination':[(132,9,16)], 'death':[(16,9,11),(17,15,15),(49,14,15)], 'judgment':[(50,1,6),(98,7,9)],
}
READ = {
 'calling': [('gebbie','call-to-faith')], 'faith': [('gebbie','call-to-faith')], 'repentance': [('gebbie','call-to-faith')],
 'sanctification': [('gebbie','call-to-self-examination')],
 'assurance': [('gebbie','call-to-assurance'),('gebbie','call-to-self-examination')],
 'supper': [('gebbie','call-to-self-examination')],
 'worship': [('murray','introduction')], 'ordinances': [('murray','conclusions-submitted')],
}
psalter = json.load(open(D+'psalter.json'))
docs = {k: json.load(open(D+f+'.json')) for k,f in [('dpw',DPW),('dfw','directory-family-worship'),('fpcg','form-of-government'),('ssk','sum-of-saving-knowledge'),('gebbie','gebbie'),('murray','murray-minority-report')]}
ids = {k: {s['id'] for s in d['sections']} for k,d in docs.items()}
rows=[]
def mk(g,i,t,w,l,s):
    r={'group':g,'id':i,'title':t}
    r['wcf']=[x.strip() for x in w.split(',') if x.strip()] if w else []
    r['lc']=l; r['sc']=s
    for k,v in REL.get(i,{}).items():
        for x in v: assert x in ids[k], (i,k,x)
        r[k]=v
    pl=[]
    for n,a,b in PS.get(i,[]):
        vmax=max(v['n'] for v in psalter[n-1]['versions'][0]['verses'])
        assert b<=vmax, (i,n,b,vmax)
        pl.append({'n':n,'v':None if (a==1 and b==vmax) else [a,b]})
    r['psalms']=pl
    if i in READ:
        for k,sec in READ[i]: assert sec in ids[k], (k,sec)
        r['reading']=[{'essay':k,'section':sec} for k,sec in READ[i]]
    return r
for row in ROWS:
    rows.append(mk(*row))
    for g,i,t,after in EXTRA:
        if row[1]==after: rows.append(mk(g,i,t,'','',''))
used = {k:set() for k in ['dpw','dfw','fpcg','ssk']}
for r in rows:
    for k in used: used[k] |= set(r.get(k,[]))
for k in used: print(k, 'unmapped:', sorted(ids[k]-used[k]))
json.dump({'rows':rows}, open(D+'harmony.json','w'), ensure_ascii=False, indent=1)
print(len(rows), 'rows')
