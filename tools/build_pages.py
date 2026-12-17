#!/usr/bin/env python3
"""Generate one static page per address, plus sitemap.xml, robots.txt and 404.html.

Each page is docs/index.html with its own title, description, canonical link and
the page's text (for search engines and link previews). The app replaces that
text when it starts. Run from anywhere; tools/bump-version.sh runs it for you.
"""
import html, json, os, re, shutil

SITE = "https://confessionalpresbyterian.com"
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs")
SUFFIX = " — The Westminster Standards"
GENERATED_DIRS = ["confession", "larger-catechism", "shorter-catechism", "doc", "harmony",
                  "psalter", "essay", "about", "search", "settings", "memory", "privacy", "wcf", "lc", "sc"]


def load(name):
    with open(os.path.join(ROOT, "data", name + ".json"), encoding="utf-8") as f:
        return json.load(f)


def e(t):
    return html.escape(t, quote=True)


def plain(t):
    t = re.sub(r"\{\{fn:\d+\}\}", "", t)
    t = re.sub(r"<[^>]+>", "", t)
    return re.sub(r"\s+", " ", html.unescape(t)).strip()


def clip(t, n=155):
    t = plain(t)
    return t if len(t) <= n else t[: n - 1].rsplit(" ", 1)[0] + "…"


def roman(n):
    out = ""
    for v, s in [(1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"),
                 (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]:
        while n >= v:
            out += s; n -= v
    return out


pages = []  # (path, title, description, body_html, canonical_path, in_sitemap)


def page(path, title, desc, body, canonical=None, sitemap=True):
    pages.append((path, title, desc, body, canonical or path, sitemap))


def paras(ps):
    return "".join("<p>" + e(plain(p)) + "</p>" for p in ps if plain(p))


# ---------- Confession ----------
wcf = load("wcf")
WCF_T = "The Westminster Confession of Faith"
toc = "".join('<li><a href="/confession/ch%d/">Chapter %s. %s</a></li>' % (i, roman(i), e(c["title"]))
              for i, c in enumerate(wcf["chapters"], 1))
page("/confession/", WCF_T,
     "The Westminster Confession of Faith (1646), in thirty-three chapters, with the Scripture proofs in the King James Version.",
     "<h1>%s</h1><ul>%s</ul>" % (WCF_T, toc))
for i, c in enumerate(wcf["chapters"], 1):
    body = "<h1>%s</h1><h2>Chapter %s: %s</h2>" % (WCF_T, roman(i), e(c["title"]))
    body += "".join("<p>%s. %s</p>" % (s.get("roman", ""), e(plain(s["text"]))) for s in c["sections"])
    t = "Chapter %s: %s — Westminster Confession of Faith" % (roman(i), c["title"])
    page("/confession/ch%d/" % i, t, clip(c["sections"][0]["text"]), body)
    page("/doc/wcf/ch%d/" % i, t, clip(c["sections"][0]["text"]), body, "/confession/ch%d/" % i, False)
page("/doc/wcf/", WCF_T, "The Westminster Confession of Faith, with links into the harmony.", "<h1>%s</h1>" % WCF_T, "/confession/", False)

# ---------- Catechisms ----------
for doc, slug, name, short in [("lc", "larger-catechism", "The Larger Catechism", "Larger Catechism"),
                               ("sc", "shorter-catechism", "The Shorter Catechism", "Shorter Catechism")]:
    d = load(doc)
    qs = d["questions"]
    toc = "".join('<li><a href="/%s/%s-%d/">Q. %d. %s</a></li>' % (slug, doc, q["n"], q["n"], e(plain(q["q"]))) for q in qs)
    intro = "The Westminster %s (1647–48): %d questions and answers, with the Scripture proofs in the King James Version." % (short, len(qs))
    page("/%s/" % slug, name, intro, "<h1>%s</h1><ul>%s</ul>" % (name, toc))
    page("/doc/%s/" % doc, name, intro, "<h1>%s</h1>" % name, "/%s/" % slug, False)
    for q in qs:
        t = "%s Q. %d: %s" % (short, q["n"], plain(q["q"]))
        body = "<h1>%s</h1><h2>Q. %d. %s</h2><p>A. %s</p>" % (name, q["n"], e(plain(q["q"])), e(plain(q["a"])))
        page("/%s/%s-%d/" % (slug, doc, q["n"]), t, clip("A. " + q["a"]), body)
        page("/doc/%s/%s-%d/" % (doc, doc, q["n"]), t, clip("A. " + q["a"]), body, "/%s/%s-%d/" % (slug, doc, q["n"]), False)

# ---------- Other documents ----------
for doc, file, title in [("fpcg", "form-of-government", "The Form of Presbyterial Church Government"),
                         ("dpw", "directory-publick-worship", "The Directory for the Publick Worship of God"),
                         ("dfw", "directory-family-worship", "The Directory for Family Worship"),
                         ("ssk", "sum-of-saving-knowledge", "The Sum of Saving Knowledge")]:
    d = load(file)
    secs = d["sections"]
    toc = "".join('<li><a href="/doc/%s/%s/">%s</a></li>' % (doc, s["id"], e(plain(s["heading"]))) for s in secs)
    first = next((p for s in secs for p in s["paragraphs"] if len(plain(p)) > 60), title)
    page("/doc/%s/" % doc, title, clip(first), "<h1>%s</h1><ul>%s</ul>" % (title, toc))
    for s in secs:
        txt = next((p for p in s["paragraphs"] if len(plain(p)) > 40), title)
        page("/doc/%s/%s/" % (doc, s["id"]), "%s — %s" % (plain(s["heading"]), title), clip(txt),
             "<h1>%s</h1><h2>%s</h2>%s" % (title, e(plain(s["heading"])), paras(s["paragraphs"])))

# ---------- Harmony ----------
rows = load("harmony")["rows"]
wcf_sec = {}
for i, c in enumerate(wcf["chapters"], 1):
    for j, s in enumerate(c["sections"], 1):
        wcf_sec["%d.%d" % (i, j)] = s["text"]


def wcf_refs(refs):
    out = []
    for r in refs or []:
        ch, rest = r.split(".")
        a, _, b = rest.partition("-")
        for k in range(int(a), int(b or a) + 1):
            if "%s.%d" % (ch, k) in wcf_sec:
                out.append(("%s.%d" % (roman(int(ch)), k), wcf_sec["%s.%d" % (ch, k)]))
    return out


toc, groups = "", []
for r in rows:
    if r["group"] not in groups:
        groups.append(r["group"]); toc += "<h2>%s</h2>" % e(r["group"])
    toc += '<p><a href="/harmony/%s/">%s</a></p>' % (r["id"], e(r["title"]))
page("/harmony/", "Harmony",
     "The Westminster Confession, Larger and Shorter Catechisms, Form of Government, Directories and Sum of Saving Knowledge side by side under each head of doctrine, with KJV proofs and the metrical Psalms.",
     "<h1>A Harmony of the Westminster Standards</h1>" + toc)
for gi in range(1, len(groups) + 1):
    page("/harmony/g%d/" % gi, "Harmony", "A harmony of the Westminster Standards.", "<h1>Harmony</h1>", "/harmony/", False)
for r in rows:
    secs = wcf_refs(r.get("wcf"))
    body = "<h1>%s</h1><p>%s</p>" % (e(r["title"]), e(r["group"]))
    body += "".join("<p>WCF %s. %s</p>" % (k, e(plain(t))) for k, t in secs)
    desc = clip(secs[0][1]) if secs else "%s — %s, in the harmony of the Westminster Standards." % (r["title"], r["group"])
    page("/harmony/%s/" % r["id"], "%s — Harmony" % r["title"], desc, body)

# ---------- Psalter ----------
psalter = load("psalter")
RECS = json.load(open(os.path.join(ROOT, "music", "recommendations.json"), encoding="utf-8"))
page("/psalter/", "The Scottish Psalter",
     "The Psalms of David in Metre, 1650: the Scottish metrical Psalter, allowed by the General Assembly of the Kirk of Scotland, with suggested tunes.",
     "<h1>The Psalms of David in Metre (1650)</h1><ul>%s</ul>" % "".join('<li><a href="/psalter/%d/">Psalm %d</a></li>' % (p["number"], p["number"]) for p in psalter))
for p in psalter:
    n = p["number"]
    body = "<h1>Psalm %d</h1>" % n
    for v in p["versions"]:
        if v.get("label"):
            body += "<h2>%s</h2>" % e(v["label"])
        if v.get("meter"):
            names = []
            for r in RECS.get(v.get("music"), []):
                if len(r) == 2 and r[0] not in names:
                    names.append(r[0])
            body += "<p>%s%s</p>" % (e(v["meter"]), (" · Tunes: " + e(", ".join(names))) if names else "")
        body += "".join("<p>%d %s</p>" % (x["n"], e(" / ".join(x["lines"]))) for x in v["verses"])
    first = " ".join(p["versions"][0]["verses"][0]["lines"])
    page("/psalter/%d/" % n, "Psalm %d — 1650 Scottish Metrical Psalter" % n, clip("Psalm %d (1650 metrical): %s" % (n, first)), body)

# ---------- Essays ----------
for key, file in [("gebbie", "gebbie"), ("murray", "murray-minority-report")]:
    d = load(file)
    body = "<h1>%s</h1>" % e(d["title"])
    for s in d["sections"]:
        if s.get("heading"):
            body += "<h2>%s</h2>" % e(plain(s["heading"]))
        body += paras(s["paragraphs"])
    first = next(p for s in d["sections"] for p in s["paragraphs"] if len(plain(p)) > 60)
    page("/essay/%s/" % key, d["title"], clip(first), body)
    for s in d["sections"]:
        if s.get("id"):
            page("/essay/%s/%s/" % (key, s["id"]), d["title"], clip(first), "<h1>%s</h1>" % e(d["title"]), "/essay/%s/" % key, False)

page("/about/", "About",
     "About this site: the Westminster Standards with KJV proofs and the 1650 metrical Psalms, prepared to serve the Presbyterian Reformed Church and like-minded churches.",
     "<h1>About</h1><p>To find a congregation, visit presbyterianreformed.org.</p>")


page("/memory/", "Catechism Memory",
     "Learn the Shorter or Larger Catechism together as a family, one question at a time, and see who has each question memorized.",
     "<h1>Catechism Memory</h1><p>Learn the Shorter or Larger Catechism together as a family.</p>")
page("/settings/", "Settings", "Text size, light or dark appearance, and saving the whole site for use without a connection.",
     "<h1>Settings</h1>", sitemap=False)
_app = open(os.path.join(ROOT, "js", "app.js"), encoding="utf-8").read()
_priv = re.search(r'var PRIVACY_HTML =\s*(.*?);\n', _app, re.S).group(1)
_priv = "".join(json.loads(x) for x in re.findall(r'"(?:[^"\\]|\\.)*"', _priv))
page("/privacy/", "Privacy", "This site and app collect no personal information. Settings and Catechism Memory progress stay on your own device.",
     "<h1>Privacy</h1>" + _priv)

# The offline download needs the names of every psalm and tune file.
_mus = os.path.join(ROOT, "music")
with open(os.path.join(_mus, "files.json"), "w", encoding="utf-8") as f:
    json.dump({"psalms": sorted(n[:-5] for n in os.listdir(os.path.join(_mus, "psalms")) if n.endswith(".json")),
               "tunes": sorted(n[:-5] for n in os.listdir(os.path.join(_mus, "tunes")) if n.endswith(".json"))}, f, separators=(",", ":"))

# ---------- Write ----------
with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as f:
    shell = f.read()


def fill(title, desc, body, canonical, robots=None):
    full = (title if "Westminster" in title else title + SUFFIX) if title else "The Westminster Standards — Presbyterian Reformed Church"
    head = ('<link rel="canonical" href="%s">\n<meta property="og:title" content="%s">\n'
            '<meta property="og:description" content="%s">\n<meta property="og:url" content="%s">\n'
            '<meta property="og:type" content="website">\n<meta property="og:site_name" content="The Westminster Standards">\n'
            '<meta property="og:image" content="%s/img/icon-512.png">\n') % (SITE + canonical, e(full), e(desc), SITE + canonical, SITE)
    if robots:
        head += '<meta name="robots" content="%s">\n' % robots
    out = re.sub(r"<title>.*?</title>", "<title>%s</title>" % e(full), shell, count=1, flags=re.S)
    out = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="%s">' % e(desc), out, count=1)
    out = re.sub(r"<!-- seo -->.*?<!-- /seo -->\n", "<!-- seo -->\n%s<!-- /seo -->\n" % head, out, count=1, flags=re.S)
    out = re.sub(r'(<main id="app"[^>]*>).*?(</main>)',
                 lambda m: m.group(1) + '\n  <p class="loading">Loading…</p>\n  <article class="prerender">%s</article>\n' % body + m.group(2),
                 out, count=1, flags=re.S)
    return out


assert "<!-- seo -->" in shell, "index.html needs <!-- seo --> … <!-- /seo --> markers in <head>"

for d in GENERATED_DIRS:
    shutil.rmtree(os.path.join(ROOT, d), ignore_errors=True)
for path, title, desc, body, canon, _ in pages:
    target = os.path.join(ROOT, path.strip("/"), "index.html")
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "w", encoding="utf-8") as f:
        f.write(fill(title, desc, body, canon))

home_desc = re.search(r'<meta name="description" content="([^"]*)">', shell).group(1)
with open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8") as f:
    f.write(fill("", html.unescape(home_desc), "", "/"))
with open(os.path.join(ROOT, "404.html"), "w", encoding="utf-8") as f:
    f.write(fill("Page", "The Westminster Standards.", "", "/", robots="noindex"))

urls = ["/"] + [p[0] for p in pages if p[5]]
with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    f.writelines("  <url><loc>%s%s</loc></url>\n" % (SITE, u) for u in urls)
    f.write("</urlset>\n")
with open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8") as f:
    f.write("User-agent: *\nAllow: /\nDisallow: /search/\n\nSitemap: %s/sitemap.xml\n" % SITE)

print("%d pages written, %d in sitemap" % (len(pages), len(urls)))
