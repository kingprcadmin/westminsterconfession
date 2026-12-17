import re, json, sys
sys.path.insert(0, '/private/tmp/claude-501/s/180369013105/scratchpad/scripts')
from common import *
from books import lookup
src = open(sys.argv[1]).read()
pages = src.split('=====PAGE ')
body_lines=[]; note_lines=[]
started=False
for pg in pages[1:]:
    lines = pg.split('\n')[1:]
    mode='body'
    for ln in lines:
        if not started:
            if ln.strip()=='The Westminster Confession of Faith': started=True
            continue
        if re.fullmatch(r'\s{10,}', ln): mode='notes'; continue
        if re.fullmatch(r'_{5,}\s*', ln): mode='body'; continue
        if re.fullmatch(r'\s*Chapter [IVXL]+\s*', ln): mode='body'
        (body_lines if mode=='body' else note_lines).append(ln)
body = norm('\n'.join(body_lines)); notes_txt = norm('\n'.join(note_lines))
# trailing page-number junk
notes_txt = re.sub(r'\s{3,}\d+\s*$','',notes_txt)
body, nxt = extract_markers(body, 1)
last = nxt-1
print('markers', last)
notes = split_notes(notes_txt, 1, last, r'(?:\(|SEE |All of |(?:[123] ?)?[A-Z]{2,3}[ \d])')
# parse chapters
chapters=[]
for m in re.finditer(r'(?ms)^Chapter ([IVXL]+)\n(.+?)\n(.*?)(?=^Chapter [IVXL]+\n|\Z)', body):
    roman, title, rest = m.group(1), m.group(2).strip(), m.group(3)
    secs=[]
    parts = re.split(r'(?m)^([IVXL]+)\. ', rest)
    for i in range(1,len(parts),2):
        t = parts[i+1]
        if roman=='I' and parts[i]=='II':
            t = re.sub(r'\n(?=[A-Z])', '\n', t)
            keep = t  # canon list: keep line breaks
            t = keep.strip()
        else:
            t = re.sub(r'\s*\n\s*',' ', t).strip()
        secs.append({'roman':parts[i], 'text':t})
    if not secs: secs=[{'roman':'I','text':re.sub(r'\s*\n\s*',' ', rest).strip()}]
    chapters.append({'roman':roman,'title':title,'sections':secs})
print('chapters', len(chapters), [len(c['sections']) for c in chapters])
# parse notes into refs
TOK = re.compile(r'(?<![A-Za-z0-9])(?:((?:[123] ?)?[A-Z]{2,3}) (\d+)(?::(\d+))?|(\d+):(\d+)|(\d+))(?= |$)')
def parse_note(t):
    refs=[]; cur=None; pos=0; book=None; ch=None
    toks=[]
    for m in TOK.finditer(t):
        if m.group(1):
            b = lookup(m.group(1))
            if not b: continue
            name, ab = b
            if name in SINGLE_CHAPTER and not m.group(3): toks.append((m, name, ab, 1, int(m.group(2))))
            elif m.group(3): toks.append((m, name, ab, int(m.group(2)), int(m.group(3))))
            else: toks.append((m, name, ab, int(m.group(2)), None))
        elif m.group(4):
            if not toks: continue
            p = toks[-1]; toks.append((m, p[1], p[2], int(m.group(4)), int(m.group(5))))
        else:
            if not toks: continue
            p = toks[-1]
            if p[4] is None: continue
            v=int(m.group(6))
            # plausible next verse: greater than previous verse in same chapter, not too far
            if v <= p[4] or v > p[4]+60: continue
            # must be followed by capital/quote/paren text
            if not re.match(r' [A-Z(\'"]', t[m.end():m.end()+2]) : continue
            toks.append((m, p[1], p[2], p[3], v))
    groups=[]
    pre = t[:toks[0][0].start()].strip() if toks else t
    def nm(mm):
        b=lookup(mm.group(1)); return (b[1] if b else mm.group(1))+' '
    pre = re.sub(r'\b((?:[123] ?)?[A-Z]{2,3}) (?=\d)', nm, pre)
    for i,(m,name,ab,c,v) in enumerate(toks):
        end = toks[i+1][0].start() if i+1<len(toks) else len(t)
        txt = t[m.end():end].strip()
        if groups and groups[-1]['book']==name and groups[-1]['ch']==c and (m.group(1) is None or True) and not m.group(1):
            groups[-1]['verses'].append({'v':v,'t':txt})
        elif v is None:
            groups.append({'book':name,'ab':ab,'ch':c,'verses':[],'note':txt})
        else:
            groups.append({'book':name,'ab':ab,'ch':c,'verses':[{'v':v,'t':txt}]})
    out=[]
    for g in groups:
        label, ref = ref_label(g['book'], g['ab'], g['ch'], [x['v'] for x in g['verses']])
        d={'label':label,'ref':ref,'verses':g['verses']}
        if g.get('note'): d['note']=g['note']
        out.append(d)
    if not out: print('UNPARSED NOTE', t[:80])
    return {'pre':pre,'refs':out} if pre else {'refs':out}
notes_out = {n: parse_note(t) for n,t in notes.items()}
json.dump({'chapters':chapters,'notes':notes_out}, open(sys.argv[2],'w'), ensure_ascii=False, indent=0)
