#!/usr/bin/env python3
"""Gather the website into ios/Westminster/Web for the iPhone app (and android/app/src/main/assets/Web).

The app serves these files itself, so everything works without a connection:
the pages, texts and music from docs/, plus the fonts and the organ notes used
for playing the psalm tunes (downloaded once into ios/vendor/ and kept there).
Run after tools/bump-version.sh, before building the app.
"""
import os, re, shutil, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(HERE, "..", "docs")
IOS = os.path.join(HERE, "..", "ios")
VENDOR = os.path.join(IOS, "vendor")
OUT = os.path.join(IOS, "Westminster", "Web")
ANDROID = os.path.join(HERE, "..", "android", "app", "src", "main", "assets", "Web")
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
FONTS = "https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Inter:wght@400;500;600&display=swap"
SOUND = "https://paulrosen.github.io/midi-js-soundfonts/abcjs/church_organ-mp3/"
NOTES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30) as r:
        return r.read()


def vendor_fonts():
    d = os.path.join(VENDOR, "fonts")
    css_path = os.path.join(d, "fonts.css")
    if os.path.exists(css_path):
        return
    os.makedirs(d, exist_ok=True)
    css = get(FONTS).decode()
    # Keep the Latin character sets; the texts use nothing else.
    blocks = re.findall(r"/\* ([\w-]+) \*/\s*(@font-face \{.*?\})", css, re.S)
    out = []
    for subset, block in blocks:
        if subset not in ("latin", "latin-ext"):
            continue
        url = re.search(r"url\((https://[^)]+)\)", block).group(1)
        name = re.sub(r"[^\w.-]", "_", url.rsplit("/", 1)[1])
        with open(os.path.join(d, name), "wb") as f:
            f.write(get(url))
        out.append("/* %s */\n%s" % (subset, block.replace(url, "/fonts/" + name)))
    with open(css_path, "w") as f:
        f.write("\n".join(out) + "\n")


def vendor_sound():
    d = os.path.join(VENDOR, "sound", "church_organ-mp3")
    os.makedirs(d, exist_ok=True)
    names = [n + str(o) for o in range(1, 7) for n in NOTES][4:62]  # E1 to D6
    for n in names:
        p = os.path.join(d, n + ".mp3")
        if not os.path.exists(p):
            with open(p, "wb") as f:
                f.write(get(SOUND + n + ".mp3"))


def main():
    vendor_fonts()
    vendor_sound()
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)
    for sub in ["css", "js", "data", "music", "img"]:
        shutil.copytree(os.path.join(DOCS, sub), os.path.join(OUT, sub))
    shutil.copy(os.path.join(DOCS, "version.json"), OUT)
    # The essays are on the website only, not in the app.
    for name in ("gebbie.json", "murray-minority-report.json"):
        os.remove(os.path.join(OUT, "data", name))
    shutil.copytree(os.path.join(VENDOR, "fonts"), os.path.join(OUT, "fonts"))
    shutil.copytree(os.path.join(VENDOR, "sound"), os.path.join(OUT, "sound"))
    with open(os.path.join(DOCS, "index.html"), encoding="utf-8") as f:
        page = f.read()
    page = re.sub(r'<link rel="preconnect"[^>]*>\n', "", page)
    page = re.sub(r'<link href="https://fonts\.googleapis\.com[^>]*>', '<link rel="stylesheet" href="/fonts/fonts.css">', page)
    page = page.replace('<link rel="manifest" href="/manifest.webmanifest">\n', "")
    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as f:
        f.write(page)
    size = sum(os.path.getsize(os.path.join(r, n)) for r, _, fs in os.walk(OUT) for n in fs)
    print("app web files ready: %.1f MB" % (size / 1e6))
    # The Android app bundles the same files.
    shutil.rmtree(ANDROID, ignore_errors=True)
    shutil.copytree(OUT, ANDROID)


main()
