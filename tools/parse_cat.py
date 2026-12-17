import re, json, sys
sys.path.insert(0, '/private/tmp/claude-501/s/180369013105/scratchpad/scripts')
from common import *
from books import lookup, ALIAS
src = open(sys.argv[1]).read()
pages = src.split('=====PAGE ')[1:]
body_lines=[]; note_lines=[]; inq=False; innotes=False
for pg in pages:
    lines = pg.split('\n')[1:]
    for ln in lines:
        if re.fullmatch(r'\s*(\(\d+\)|ref-\d+)\s*', ln): innotes=True; continue
        if not inq:
            if ln.startswith('Q. 1.'): inq=True
            else: continue
        if re.fullmatch(r'\s*\d+\s*', ln): continue  # page numbers
        if re.fullmatch(r'\s*WESTMINSTER .*CATECHISM\s*|\s*WITH PROOF TEXTS\s*', ln): continue
        (note_lines if innotes else body_lines).append(ln)
body = norm('\n'.join(body_lines)); notes_txt = norm('\n'.join(note_lines))
body, nxt = extract_markers(body, 1); last=nxt-1
print('markers', last)
names = sorted([k for k in set(n for n,_ in ALIAS.values())], key=len, reverse=True)
BOOKRE = '(?:' + '|'.join(re.escape(n) for n in names+['Psalms','Song of Songs']) + ')'
notes = split_notes(notes_txt, 1, last, r'(?:With |See |Compare |Cf\. )?' + r'(?:[123] )?[A-Z][a-z]+\.?(?: of Solomon)? (?:\d|chapters? )')
qs=[]
for m in re.finditer(r'(?ms)^Q\. (\d+)\. (.*?)\nA\. (.*?)(?=^Q\. \d+\. |\Z)', body):
    q = re.sub(r'\s*\n\s*',' ', m.group(2)).strip(); a = re.sub(r'\s*\n\s*',' ', m.group(3)).strip()
    qs.append({'n':int(m.group(1)),'q':q,'a':a})
print('questions', len(qs), qs[-1]['n'])
REF = re.compile(r'(?:(With|See|Compare|Cf\.) )?(' + BOOKRE + r') (\d+)((?::[\d]+(?:[-–]\d+)?(?:, ?\d+(?:[-–]\d+)?)*)?(?:; ?\d+:\d+(?:[-–]\d+)?)*)\.(?= |$)')
def parse_note(t):
    ms=list(REF.finditer(t)); out=[]
    pre = t[:ms[0].start()].strip() if ms else t
    for i,m in enumerate(ms):
        end = ms[i+1].start() if i+1<len(ms) else len(t)
        name, ab = lookup(m.group(2))
        cv = m.group(3)+m.group(4)
        if name in __import__('books').SINGLE_CHAPTER and ':' not in cv: cv=cv
        out.append({'label':f"{ab} {cv}".replace('–','-'), 'ref':f"{name} {cv}", 'text':t[m.end():end].strip(), **({'prefix':m.group(1)} if m.group(1) else {})})
    if not out: print('UNPARSED', t[:80])
    return {'pre':pre,'refs':out} if pre else {'refs':out}
notes_out={n:parse_note(t) for n,t in notes.items()}
json.dump({'questions':qs,'notes':notes_out}, open(sys.argv[2],'w'), ensure_ascii=False, indent=0)
