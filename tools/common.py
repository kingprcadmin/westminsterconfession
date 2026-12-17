import re, sys
sys.path.insert(0, '/private/tmp/claude-501/s/180369013105/scratchpad/scripts')
from books import lookup, SINGLE_CHAPTER

def norm(s):
    s = s.replace('’',"'").replace('‘',"'").replace('“','"').replace('”','"')
    return re.sub(r'[ \t]+',' ', s)

def extract_markers(body, start, end_hint=None):
    """Replace sequential superscript footnote numbers in body text with tokens {{fn:N}}.
    Returns (new_body, next_n)."""
    out=[]; pos=0; spos=0; n=start
    while True:
        m = re.compile(r"(?<=[A-Za-z;,.:)'\"\]?!]) ?" + str(n) + r"(?![\d:])").search(body, spos)
        if not m: break
        if re.search(r'Q\. ?$', body[max(0,m.start()-3):m.start()+(1 if body[m.start()]==' ' else 0)]):
            spos = m.end(); continue
        # ensure no later-number confusion: next char should not be digit (handled)
        out.append(body[pos:m.start()]); out.append('{{fn:%d}}' % n)
        pos = spos = m.end(); n += 1
    out.append(body[pos:])
    return ''.join(out), n

def split_notes(text, first, last, head_re):
    """Split concatenated notes text into dict n->text using sequential numbers at line starts."""
    notes={}; pos=0
    starts=[]
    for n in range(first, last+1):
        m = re.compile(r'(?:^|\n)' + str(n) + r'(?:' + str(n) + r')? ?(?=' + head_re + ')').search(text, pos)
        if not m:
            print('MISSING NOTE', n); continue
        starts.append((n, m.start(), m.end())); pos = m.end()
    for i,(n,s,e) in enumerate(starts):
        end = starts[i+1][1] if i+1 < len(starts) else len(text)
        notes[n] = re.sub(r'\s+',' ', text[e:end]).strip()
    return notes

def fmt_verses(vs):
    vs = sorted(set(vs)); parts=[]; i=0
    while i < len(vs):
        j=i
        while j+1 < len(vs) and vs[j+1]==vs[j]+1: j+=1
        parts.append(str(vs[i]) if i==j else f"{vs[i]}-{vs[j]}"); i=j+1
    return ','.join(parts)

def ref_label(book, ab, ch, vs):
    if book in SINGLE_CHAPTER:
        return f"{ab} {fmt_verses(vs)}" if vs else ab, f"{book} {fmt_verses(vs)}"
    if not vs: return f"{ab} {ch}", f"{book} {ch}"
    return f"{ab} {ch}:{fmt_verses(vs)}", f"{book} {ch}:{fmt_verses(vs)}"
