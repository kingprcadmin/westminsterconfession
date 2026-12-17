# The Westminster Standards — Presbyterian Reformed Church

Static website. Everything in `docs/` is the site, published to https://confessionalpresbyterian.com by the GitHub Actions workflow in `.github/workflows/pages.yml` on every push to `main`. No build step.

Preview locally: `python3 -m http.server 8765 --directory docs`, then open http://localhost:8765

- `docs/data/harmony.json`: the harmony table. Each row lists the Confession sections, Larger/Shorter Catechism questions, sections of the other documents (fpcg, dpw, dfw, ssk), the psalms to sing (`{"n": 19, "v": [7, 11]}`; `v: null` means the whole psalm), and further reading. Edit this file to change the harmony.
- `docs/data/*.json`: the texts. wcf, lc and sc come from the PDFs; the others come from thewestminsterstandard.org and the two essays.
- `tools/`: the scripts that produced the data (harmony_core.py and build_harmony.py define the mappings).
- Scripture references are tagged by Logos Reftagger (KJV), loaded in `docs/index.html`.

- When you change files, bump `?v=` in `docs/index.html` and `DATA_VERSION` in `docs/js/app.js` so visitors do not get stale cached copies.
- Shorter Catechism proofs are the 1648 originals (from thewestminsterstandard.org) with KJV text filled in from a public-domain KJV; built by `tools/sc1648.py`.

Before pushing a change, run `tools/bump-version.sh`. Open pages check `docs/version.json` and reload once when a newer release is live, so visitors see changes without a hard refresh.

Each page has its own address (for example `/confession/ch21/` or `/psalter/23/`). `tools/build_pages.py` writes a small file for every address with its title, description and text, plus `sitemap.xml`, `robots.txt` and `404.html`; `tools/bump-version.sh` runs it. `docs/sw.js` keeps the site and its texts on the device so it works offline.

Psalter pages can show each psalm set to music, with the words under the notes, a verse range, playback and a Print button for bulletins. The music comes from the Integrated Psalter App (alpha.psalterapp.com) by Jonathan Levi, used with permission: `docs/music/` holds his psalm and tune files, and `docs/js/music.js` holds his lyric-fitting code together with the abcjs engraving library (MIT licence). The tunes offered for each psalm are his own recommendations, in `docs/music/recommendations.json`.

`psalm-links.md` lists the metrical psalms linked to each head of doctrine, for review.

## Settings, offline copy and Catechism Memory

- `/settings/` sets text size and light or dark appearance, and saves the whole site for offline use
  (the texts, every psalm and tune listed in `docs/music/files.json`, and the organ notes the player uses).
  `build_pages.py` writes `files.json`. Fonts and organ notes are kept in the `wh-ext` cache across versions.
- `/memory/` tracks each family member's progress in the Shorter or Larger Catechism
  (not started, working, memorized). Progress stays in the browser's localStorage; the page can save and restore a backup file.
- `/privacy/` is the privacy policy (the text lives in `PRIVACY_HTML` in `app.js`; `build_pages.py` copies it into the static page).
- App icons: a gold outline of Westminster Abbey (two towers, gable and door) in an oval on oxblood, in the proportions of the PRC emblem, drawn by `swift tools/make_app_icon.swift OUT.png SIZE [SCALE]` (1024 for `app-icon-1024.png` and the iPhone app; 512, 192 and 180 for the web icons; scale 0.8 for the maskable icon).

## iPhone app (ios/)

A SwiftUI app with three tabs (Psalter, Catechesis, Standards), each showing the site's pages from
files bundled in the app, so everything works offline. Fonts and the organ notes live in `ios/vendor/`.

    sh tools/bump-version.sh          # as for the website
    python3 tools/build_app_web.py    # copies docs/ into ios/Westminster/Web
    open ios/Westminster/Westminster.xcodeproj

Inside the app the page gets the class `in-app` (the user agent contains `WestminsterApp`): the site
header and footer are hidden, and print, share and full-screen requests go to iOS through
`window.webkit.messageHandlers.app`.
