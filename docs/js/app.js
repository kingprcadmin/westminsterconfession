/* A Harmony of the Westminster Standards — single-page app (no build step). */
(function () {
  "use strict";
  var DATA_VERSION = "67"; // bump when data files change, so returning visitors get fresh copies

  // ---------- Document registry ----------
  var DOCS = {
    wcf:  { file: "wcf",  short: "Confession", title: "The Westminster Confession of Faith", abbr: "WCF" },
    lc:   { file: "lc",   short: "Larger Catechism", title: "The Larger Catechism", abbr: "LC" },
    sc:   { file: "sc",   short: "Shorter Catechism", title: "The Shorter Catechism", abbr: "SC" },
    fpcg: { file: "form-of-government", short: "Form of Government", title: "The Form of Presbyterial Church Government", abbr: "FPCG" },
    dpw:  { file: "directory-publick-worship", short: "Directory for Publick Worship", title: "The Directory for the Publick Worship of God", abbr: "DPW" },
    dfw:  { file: "directory-family-worship", short: "Directory for Family Worship", title: "The Directory for Family Worship", abbr: "DFW" },
    ssk:  { file: "sum-of-saving-knowledge", short: "Sum of Saving Knowledge", title: "The Sum of Saving Knowledge", abbr: "SSK" }
  };
  var OTHER = ["fpcg", "dpw", "dfw", "ssk"];
  var ESSAYS = {
    gebbie: { file: "gebbie", eyebrow: "Experimental Religion" },
    murray: { file: "murray-minority-report", eyebrow: "Psalmody" }
  };

  var MODES = [
    { id: "wcf", label: "Confession", note: "The Confession of Faith alone, chapter by chapter." },
    { id: "cat", label: "Confession & Catechisms", note: "The Confession beside the Larger and Shorter Catechisms." },
    { id: "all", label: "All the Standards", note: "Adds the Form of Presbyterial Church Government, both Directories, and the Sum of Saving Knowledge beneath each head of doctrine." }
  ];
  var PROOF_MODES = [
    { id: "off", label: "Hidden" },
    { id: "refs", label: "References" },
    { id: "full", label: "Full text" }
  ];

  // ---------- State ----------
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("wh." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("wh." + k, JSON.stringify(v)); } catch (e) {} }
  };
  var state = {
    mode: store.get("mode", "cat"),
    proofs: store.get("proofs", "refs"),
    psalms: store.get("psalms", true),
    chapters: store.get("chapters", true),
    docProofs: store.get("docProofs", "refs")
  };

  var cache = {};
  function load(name) {
    if (!cache[name]) {
      cache[name] = fetch("/data/" + name + ".json?v=" + DATA_VERSION).then(function (r) {
        if (!r.ok) throw new Error("Could not load " + name);
        return r.json();
      });
    }
    return cache[name];
  }
  function loadDoc(id) { return load(DOCS[id].file); }

  // ---------- The iPhone app ----------
  // The app shows these pages inside its own tabs and passes a few requests (print, share, full screen) to iOS.
  var IN_APP = document.documentElement.classList.contains("in-app");
  // An iPad shows the desktop-style browser name with a touch screen; mark it before the first page is drawn.
  if (IN_APP && /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) document.documentElement.classList.add("ipad");
  function native(msg) { try { window.webkit.messageHandlers.app.postMessage(msg); return true; } catch (e) { return false; } }
  // On an iPhone the tab bar (Psalter, Catechesis, Standards) slides away while reading down the page and
  // comes back on scrolling up; a tap on the words (not on a link or button) shows or hides it too.
  var tabsShown = true, tabsAt = 0, lastScrollY = 0;
  function showTabs(on) {
    if (on === tabsShown || document.documentElement.classList.contains("ipad")) return;
    tabsShown = on; tabsAt = Date.now();
    native({ type: "tabs", show: on });
  }
  if (IN_APP) {
    window.addEventListener("scroll", function () {
      var y = window.scrollY, dy = y - lastScrollY;
      if (Date.now() - tabsAt < 450) { lastScrollY = y; return; }
      if (y < 40) showTabs(true);
      else if (dy > 14) showTabs(false);
      else if (dy < -14) showTabs(true);
      else return;
      lastScrollY = y;
    }, { passive: true });
    document.addEventListener("click", function (e) {
      if (document.body.classList.contains("music-full")) return;
      if (e.target.closest("a, button, input, select, textarea, label, summary, details > *:first-child, [role=button], [onclick], .pv-pane, .mem-grid")) return;
      var sel = window.getSelection && String(window.getSelection());
      if (sel) return;
      showTabs(!tabsShown);
    });
  }

  // ---------- Utilities ----------
  var app = document.getElementById("app");
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  // Allow only a few inline tags from fetched HTML.
  var ALLOWED = { EM: 1, I: 1, STRONG: 1, B: 1, SUP: 1, SUB: 1, BR: 1, SMALL: 1 };
  function clean(html) {
    var t = document.createElement("template");
    t.innerHTML = String(html || "");
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 1) {
          walk(ch);
          if (!ALLOWED[ch.tagName]) {
            while (ch.firstChild) ch.parentNode.insertBefore(ch.firstChild, ch);
            ch.parentNode.removeChild(ch);
          } else {
            Array.prototype.slice.call(ch.attributes).forEach(function (a) { ch.removeAttribute(a.name); });
          }
        } else if (ch.nodeType !== 3) {
          ch.parentNode.removeChild(ch);
        }
      });
    })(t.content);
    return t.innerHTML;
  }
  function stripTags(html) { var d = document.createElement("div"); d.innerHTML = clean(html); return d.textContent; }
  function expand(spec) {
    var out = [];
    String(spec || "").split(",").forEach(function (p) {
      p = p.trim(); if (!p) return;
      var m = p.split("-"); var a = +m[0], b = +(m[1] || m[0]);
      for (var i = a; i <= b; i++) out.push(i);
    });
    return out;
  }
  function roman(n) {
    var r = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]], s = "";
    var big = [[50, "L"], [40, "XL"]];
    big.concat(r).forEach(function (x) { while (n >= x[0]) { s += x[1]; n -= x[0]; } });
    return s;
  }
  function h(tag, attrs, html) {
    var a = "";
    for (var k in attrs) if (attrs[k] != null && attrs[k] !== false) a += " " + k + '="' + esc(attrs[k]) + '"';
    return "<" + tag + a + ">" + (html || "") + "</" + tag + ">";
  }
  function tagRefs(el) {
    try { if (window.refTagger && typeof window.refTagger.tag === "function") window.refTagger.tag(el || app); } catch (e) {}
  }
  function setTitle(t) { document.title = t ? t + " — The Westminster Standards" : "The Westminster Standards — Presbyterian Reformed Church"; }

  // ---------- Footnotes & proofs ----------
  // Text from the PDFs carries {{fn:N}} markers.
  function withMarkers(text, doc) {
    return esc(text).replace(/\{\{fn:(\d+)\}\}/g, function (_, n) {
      return '<sup class="fn"><button type="button" data-doc="' + doc + '" data-fn="' + n + '" aria-expanded="false" aria-label="' + (doc === "sc" ? "Proofs for Q. " + n : "Proof " + n) + '">' + (doc === "sc" ? "†" : n) + "</button></sup>";
    });
  }
  function markersIn(text) {
    var out = [], re = /\{\{fn:(\d+)\}\}/g, m;
    while ((m = re.exec(text))) out.push(+m[1]);
    return out;
  }
  function prePhrase(pre) {
    return esc(pre.replace(/^SEE\b/, "See").replace(/^\(\s*$/, "").replace(/[,(]\s*$/, ""));
  }
  function renderNote(doc, n, notes) {
    var note = notes[n]; if (!note) return "";
    var refs = note.refs || [];
    var labels = [];
    if (note.pre) labels.push('<span class="proof-pre">' + prePhrase(note.pre) + "</span>");
    refs.forEach(function (r) {
      var lab = (r.prefix ? r.prefix + " " : "") + r.label + (r.note ? " " + r.note : "");
      labels.push('<span class="ref">' + esc(lab) + "</span>");
    });
    var body = refs.map(function (r) {
      var txt;
      if (r.verses) {
        if (!r.verses.length) return "";
        txt = r.verses.map(function (v, i) { return (i ? " <sup>" + v.v + "</sup>" : "") + esc(v.t); }).join("");
      } else {
        txt = esc(r.text || "");
      }
      if (!txt) return "";
      return '<p class="proof-text no-reftag"><span class="vref">' + esc(r.label) + "</span>" + txt + "</p>";
    }).join("");
    return '<div class="proof" id="' + doc + "-fn-" + n + '">' + (doc === "sc" ? "" : '<span class="proof-n">' + n + "</span>") + '<span class="proof-refs">' + labels.join("; ") + "</span>" + body + "</div>";
  }
  var proofOverride = null; // set while rendering the standalone Confession/Catechism tabs
  function renderProofs(doc, text, notes, forceMode) {
    var mode = forceMode || proofOverride || state.proofs;
    if (mode === "off") return "";
    var ns = markersIn(text);
    if (!ns.length) return "";
    return '<div class="proofs' + (mode === "refs" ? " refs-only" : "") + '">' + ns.map(function (n) { return renderNote(doc, n, notes); }).join("") + "</div>";
  }

  // Click a footnote number: show that proof (with full text) just below its paragraph.
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("sup.fn button");
    if (!b) return;
    var doc = b.getAttribute("data-doc"), n = +b.getAttribute("data-fn");
    var host = b.closest("[data-proof-host]");
    if (!host) return;
    var existing = host.querySelector('.proofs.single[data-n="' + n + '"]');
    if (existing) { existing.remove(); b.setAttribute("aria-expanded", "false"); return; }
    loadDoc(doc).then(function (data) {
      var div = document.createElement("div");
      div.className = "proofs single"; div.setAttribute("data-n", n);
      div.innerHTML = renderNote(doc, n, data.notes);
      host.appendChild(div);
      b.setAttribute("aria-expanded", "true");
      tagRefs(div);
    });
  });

  // ---------- Text renderers for each document ----------
  function wcfSection(wcf, ch, sec, opts) {
    var chap = wcf.chapters[ch - 1]; if (!chap) return "";
    var s = chap.sections[sec - 1]; if (!s) return "";
    var body;
    if (ch === 1 && sec === 2) {
      // The canon is a list of books.
      var lines = s.text.split("\n");
      var intro = [], books = [], tail = [];
      lines.forEach(function (l) {
        l = l.trim(); if (!l) return;
        if (/^All which/.test(l) || tail.length) tail.push(l);
        else if (/^(Under the name|Old and New|Of the Old|Of the New|The Gospels|Paul's)/.test(l) && !books.length) intro.push(l);
        else books.push(l);
      });
      // Old Testament in one column, New in the other; the Confession's own headings kept.
      var cols = [[], []], c = 0, head = function (t) { return /^(Of the|The Gospels according|Paul's Epistles)/.test(t); };
      intro = intro.filter(function (l) { if (/^Of the Old/.test(l)) { cols[0].push(l); return false; } return true; });
      books.forEach(function (b) { if (/^Of the New/.test(b)) c = 1; cols[c].push(b); });
      body = withMarkers(intro.join(" "), "wcf") + '<div class="canon">' + cols.map(function (col) {
        return "<ul>" + col.map(function (b) { return head(b) ? '<li class="canon-h">' + esc(b.replace(/:$/, "")) + "</li>" : "<li>" + esc(b.replace(/;$/, "")) + "</li>"; }).join("") + "</ul>";
      }).join("") + "</div>" + withMarkers(tail.join(" "), "wcf");
    } else {
      body = withMarkers(s.text, "wcf");
    }
    var label = (opts && opts.full) ? roman(ch) + "." + s.roman : s.roman + ".";
    return '<div class="para" data-proof-host id="wcf-' + ch + "-" + sec + '"><p class="para"><span class="para-num">' + label + "</span>" + body + "</p>" + renderProofs("wcf", s.text, wcf.notes) + "</div>";
  }
  function qaBlock(doc, data, n) {
    var q = data.questions[n - 1]; if (!q) return "";
    var all = q.q + " " + q.a;
    return '<div class="qa" data-proof-host id="' + doc + "-" + n + '"><p class="q"><span class="qn">Q. ' + n + "</span>" + withMarkers(q.q, doc) + '</p><p class="a">' + withMarkers(q.a, doc) + "</p>" + renderProofs(doc, all, data.notes) + "</div>";
  }
  function parseWcfRefs(list) {
    // ["1.6-7", "2.3"] -> [[1,6],[1,7],[2,3]]
    var out = [];
    (list || []).forEach(function (r) {
      var p = r.split("."); var ch = +p[0];
      expand(p[1]).forEach(function (s) { out.push([ch, s]); });
    });
    return out;
  }

  // ---------- Psalms ----------
  function psalmVersesHtml(ps, range, opts) {
    // Lay out the sung stanzas (usually four lines), stacked vertically.
    opts = opts || {};
    var vs = ps.versions[opts.version || 0] || ps.versions[0];
    var a = range ? range[0] : 0, b = range ? range[1] : 1e9;
    var sectionOf = {};
    vs.verses.forEach(function (v) { if (v.section) sectionOf[v.n] = v.section; });
    var cur = 1, lastSection = null, out = "";
    (vs.stanzas || []).forEach(function (st, i) {
      var nums = [], lines = st.map(function (ln) {
        if (ln[0] != null) cur = ln[0];
        nums.push(cur);
        return "<span>" + esc(ln[1]) + "</span>";
      }).join("");
      var inRange = nums.some(function (n) { return n >= a && n <= b; });
      if (!opts.whole && !inRange) return;
      var sec = sectionOf[nums[0]];
      if (sec && sec !== lastSection) { out += '<div class="section-label">' + esc(sec) + "</div>"; lastSection = sec; }
      var hl = opts.whole && range && inRange ? " hl" : "";
      out += '<div class="stanza' + hl + '" data-v0="' + nums[0] + '" data-v1="' + nums[nums.length - 1] + '"><span class="vn">' + (IN_APP ? nums[0] : i + 1) + '</span><div class="lines">' + lines + "</div></div>";
    });
    return '<div class="stanzas">' + out + "</div>";
  }
  function psalmRangeLabel(p) {
    return "Psalm " + p.n + (p.v ? " · vv. " + p.v[0] + (p.v[1] !== p.v[0] ? "–" + p.v[1] : "") : "");
  }
  function singStrip(row) {
    if (!state.psalms || !row.psalms || !row.psalms.length) return "";
    var chips = row.psalms.map(function (p, i) {
      return '<button type="button" class="chip no-reftag" data-psalm="' + p.n + '" data-range="' + (p.v ? p.v.join("-") : "") + '" aria-expanded="false" title="' + esc(p.why || "") + '">' + esc(psalmRangeLabel(p)) + "</button>";
    }).join(" ");
    return '<div class="sing"><div class="sing-head"><p class="sing-label">Sing · 1650 Psalter</p>' + chips + '</div><div class="psalm-inline"></div></div>';
  }
  document.addEventListener("click", function (e) {
    var chip = e.target.closest && e.target.closest(".chip[data-psalm]");
    if (!chip) return;
    var strip = chip.closest(".sing"); var box = strip.querySelector(".psalm-inline");
    var open = chip.getAttribute("aria-expanded") === "true";
    strip.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-expanded", "false"); });
    if (open) { box.innerHTML = ""; return; }
    chip.setAttribute("aria-expanded", "true");
    var n = +chip.getAttribute("data-psalm"); var r = chip.getAttribute("data-range");
    var range = r ? r.split("-").map(Number) : null;
    load("psalter").then(function (psalter) {
      var ps = psalter[n - 1];
      box.innerHTML = '<div class="psalm no-reftag"><p class="psalm-meta">Psalm ' + n + (ps.versions[0].meter ? " · " + esc(ps.versions[0].meter) : "") + ' · <a href="/psalter/' + n + '">Whole psalm →</a></p>' + psalmVersesHtml(ps, range) + "</div>";
    });
  });

  // ---------- Harmony view ----------
  function readingStrip(row) {
    if (IN_APP || !row.reading || !row.reading.length) return "";
    var names = { gebbie: "Gebbie, Experimental Religion", murray: "Murray & Young, Minority Report on Psalmody" };
    return '<div class="reading"><p class="sing-label reading-label">Further reading</p>' + row.reading.map(function (r) {
      return '<a class="read-link" href="/essay/' + r.essay + "/" + esc(r.section) + '">' + esc(names[r.essay] || r.essay) + " · " + esc(r.section.replace(/-/g, " ")) + "</a>";
    }).join("") + "</div>";
  }
  function relatedBlock(row, docs, openFirst) {
    if (state.mode !== "all") return "";
    var cards = [];
    OTHER.forEach(function (id) {
      (row[id] || []).forEach(function (secId) {
        var d = docs[id]; if (!d) return;
        var sec = d.sections.filter(function (s) { return s.id === secId; })[0];
        if (!sec) return;
        var paras = sec.paragraphs.map(function (p) { return "<p>" + clean(p) + "</p>"; }).join("");
        cards.push('<details class="rel"' + (openFirst && !cards.length ? " open" : "") + '><summary><span class="rel-doc">' + esc(DOCS[id].short) + '</span><span class="rel-title">' + esc(sec.heading) + '</span></summary><div class="rel-body">' + paras + '<p class="rel-more"><a href="/doc/' + id + "/" + esc(sec.id) + '">Read in context →</a></p></div></details>');
      });
    });
    if (!cards.length) return "";
    return '<div class="related"><p class="related-label">Also in the Standards</p><div class="rel-grid">' + cards.join("") + "</div></div>";
  }

  function renderHarmony(focus) {
    setTitle("Harmony");
    var needs = [load("harmony"), loadDoc("wcf")];
    if (state.mode !== "wcf") needs.push(loadDoc("lc"), loadDoc("sc"));
    if (state.mode === "all") OTHER.forEach(function (id) { needs.push(loadDoc(id).catch(function () { return null; })); });
    app.innerHTML = '<p class="loading">Loading the Standards…</p>';
    return Promise.all(needs).then(function (res) {
      var harmony = res[0], wcf = res[1], lc = res[2], sc = res[3];
      var docs = {};
      if (state.mode === "all") OTHER.forEach(function (id, i) { docs[id] = res[4 + i]; });

      var rows = harmony.rows.filter(function (r) {
        if (state.mode === "wcf") return r.wcf && r.wcf.length;
        if (state.mode === "cat") return (r.wcf && r.wcf.length) || r.lc || r.sc;
        return true;
      });
      var groups = [];
      rows.forEach(function (r) {
        var g = groups[groups.length - 1];
        if (!g || g.title !== r.group) { g = { title: r.group, rows: [] }; groups.push(g); }
        g.rows.push(r);
      });

      var modeBtns = MODES.map(function (m) { return '<button type="button" data-mode="' + m.id + '" aria-pressed="' + (state.mode === m.id) + '">' + esc(m.label) + "</button>"; }).join("");
      var proofBtns = PROOF_MODES.map(function (m) { return '<button type="button" data-proofs="' + m.id + '" aria-pressed="' + (state.proofs === m.id) + '">' + esc(m.label) + "</button>"; }).join("");
      var modeNote = MODES.filter(function (m) { return m.id === state.mode; })[0].note;

      var toc = '<nav class="toc" aria-label="Heads of doctrine"><ol>' + groups.map(function (g, i) {
        var m = g.title.match(/^([IVXL]+)\.\s*(.*)$/);
        var num = m ? m[1] : "";
        var t = m ? m[2] : g.title;
        return '<li><a href="/harmony/g' + i + '" data-target="g' + i + '"><span class="num">' + num + "</span>" + esc(t) + "</a></li>";
      }).join("") + "</ol></nav>";

      var cols = state.mode === "wcf" ? 1 : 3;
      var body = groups.map(function (g, gi) {
        return '<section class="group" id="g' + gi + '"><h2 class="group-title">' + esc(g.title) + "</h2>" + g.rows.map(function (row) {
          var wcfHtml = parseWcfRefs(row.wcf).map(function (cs) { return wcfSection(wcf, cs[0], cs[1], { full: true }); }).join("");
          var colsHtml;
          var core = (row.wcf && row.wcf.length) || row.lc || row.sc;
          if (!core) {
            colsHtml = "";
          } else if (cols === 1) {
            colsHtml = '<div class="cols n1"><div class="col">' + wcfHtml + "</div></div>";
          } else {
            var lcHtml = expand(row.lc).map(function (n) { return qaBlock("lc", lc, n); }).join("");
            var scHtml = expand(row.sc).map(function (n) { return qaBlock("sc", sc, n); }).join("");
            var empty = '<p class="col-empty">—</p>';
            colsHtml = '<div class="cols n3">' +
              '<div class="col"><p class="col-label">Confession of Faith</p>' + (wcfHtml || empty) + "</div>" +
              '<div class="col"><p class="col-label">Larger Catechism</p>' + (lcHtml || empty) + "</div>" +
              '<div class="col"><p class="col-label">Shorter Catechism</p>' + (scHtml || empty) + "</div></div>";
          }
          var refs = [];
          if (row.wcf && row.wcf.length) refs.push("WCF " + row.wcf.map(function (r) { return roman(+r.split(".")[0]) + "." + r.split(".")[1]; }).join(", "));
          if (cols === 3 && row.lc) refs.push("LC " + row.lc);
          if (cols === 3 && row.sc) refs.push("SC " + row.sc);
          return '<article class="row" id="' + esc(row.id) + '"><div class="row-head"><h3 class="row-title">' + esc(row.title) + '</h3><a class="row-link no-reftag" href="/harmony/' + esc(row.id) + '" title="Link to this head">' + esc(refs.join(" · ")) + "</a></div>" + colsHtml + relatedBlock(row, docs, !core) + readingStrip(row) + singStrip(row) + "</article>";
        }).join("") + "</section>";
      }).join("");

      app.innerHTML =
        '<div class="page-head wide"><p class="eyebrow">A Harmony</p><h1>The Westminster Standards</h1><p class="lede">Arranged by head of doctrine, with Scripture proofs and the metrical Psalms.</p></div>' +
        '<div class="toolbar' + (toolsOpen ? " open" : "") + '" role="region" aria-label="Harmony options">' +
          '<button type="button" class="tools-toggle" aria-expanded="' + toolsOpen + '" aria-controls="tool-panel"><span class="tools-toggle-label">Options</span><span class="tools-summary">' +
            esc(MODES.filter(function (m) { return m.id === state.mode; })[0].label) + " · " + esc(PROOF_MODES.filter(function (m) { return m.id === state.proofs; })[0].label) + "</span></button>" +
          '<div class="tool-panel" id="tool-panel">' +
          tool("Documents", '<div class="seg" role="group" aria-label="Documents shown">' + modeBtns + "</div>") +
          tool("Proof Texts", '<div class="seg" role="group" aria-label="Proof texts">' + proofBtns + "</div>") +
          tool("Psalms", onOff("psalms")) +
          tool("Chapters", onOff("chapters")) +
          "</div>" +
          '<form class="search" role="search" id="search-form"><input type="search" name="q" placeholder="Search" aria-label="Search the Standards"></form>' +
          '<p class="mode-note">' + esc(modeNote) + "</p>" +
        "</div>" +
        '<div class="harmony' + (state.chapters ? "" : " no-toc") + '">' + (state.chapters ? toc : "") + '<div class="harmony-body">' + body + "</div></div>";

      bindToolbar();
      observeToc();
      tagRefs(app);
      if (focus) scrollToId(focus);
    });
  }

  var toolsOpen = false; // phone layout: the Harmony options start folded away
  function tool(label, html) { return '<div class="tool">' + html + '<span class="tool-label">' + label + "</span></div>"; }
  function onOff(key) {
    return '<div class="seg" role="group" aria-label="' + key + '">' +
      '<button type="button" data-onoff="' + key + '" data-val="1" aria-pressed="' + !!state[key] + '">On</button>' +
      '<button type="button" data-onoff="' + key + '" data-val="0" aria-pressed="' + !state[key] + '">Off</button></div>';
  }
  function bindToolbar() {
    app.querySelectorAll("[data-mode]").forEach(function (b) {
      b.addEventListener("click", function () { changeOption("mode", b.getAttribute("data-mode")); });
    });
    app.querySelectorAll("[data-proofs]").forEach(function (b) {
      b.addEventListener("click", function () { changeOption("proofs", b.getAttribute("data-proofs")); });
    });
    app.querySelectorAll("[data-onoff]").forEach(function (b) {
      b.addEventListener("click", function () { changeOption(b.getAttribute("data-onoff"), b.getAttribute("data-val") === "1"); });
    });
    var tt = app.querySelector(".tools-toggle");
    if (tt) tt.addEventListener("click", function () {
      toolsOpen = !toolsOpen;
      tt.parentNode.classList.toggle("open", toolsOpen); tt.setAttribute("aria-expanded", String(toolsOpen));
    });
    var sf = document.getElementById("search-form");
    if (sf) sf.addEventListener("submit", function (e) {
      e.preventDefault(); var q = sf.q.value.trim(); if (q) navigate("/search/" + encodeURIComponent(q) + "/");
    });
  }
  // Re-render, keeping the reader's place.
  var STANDALONE = { confession: "wcf", "larger-catechism": "lc", "shorter-catechism": "sc" };
  var SLUG = { wcf: "confession", lc: "larger-catechism", sc: "shorter-catechism" };
  function changeOption(k, v) {
    var anchor = firstVisible();
    state[k] = v; store.set(k, v);
    var p = route();
    var render = p[0] === "doc" ? renderDoc(p[1], anchor) : STANDALONE[p[0]] ? renderDoc(STANDALONE[p[0]], anchor, true) : renderHarmony(anchor);
    return render;
  }
  function firstVisible() {
    var els = app.querySelectorAll(".row, .doc-body h2, .doc-body [id]");
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (r.bottom > 160) return els[i].id;
    }
    return null;
  }
  function scrollToId(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    // Fonts and Scripture links can shift the page just after it draws; settle on the target again
    // unless the reader has started scrolling.
    var y = window.scrollY;
    function again() { if (Math.abs(window.scrollY - y) < 4) { el.scrollIntoView({ block: "start" }); y = window.scrollY; } }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
    setTimeout(again, 400); setTimeout(again, 1200);
  }
  var tocObserver;
  function observeToc() {
    if (tocObserver) tocObserver.disconnect();
    var links = {};
    app.querySelectorAll(".toc a[data-target]").forEach(function (a) { links[a.getAttribute("data-target")] = a; });
    if (!("IntersectionObserver" in window)) return;
    tocObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove("current"); });
          var a = links[en.target.id]; if (a) { a.classList.add("current"); }
        }
      });
    }, { rootMargin: "-160px 0px -70% 0px" });
    app.querySelectorAll("section.group").forEach(function (s) { tocObserver.observe(s); });
  }

  // ---------- Single document view ----------
  function harmonyIndex() {
    return load("harmony").then(function (hm) {
      var idx = { wcf: {}, lc: {}, sc: {}, fpcg: {}, dpw: {}, dfw: {}, ssk: {}, psalm: {} };
      hm.rows.forEach(function (r) {
        parseWcfRefs(r.wcf).forEach(function (cs) { (idx.wcf[cs[0]] = idx.wcf[cs[0]] || []).indexOf(r) < 0 && idx.wcf[cs[0]].push(r); });
        expand(r.lc).forEach(function (n) { (idx.lc[n] = idx.lc[n] || []).push(r); });
        expand(r.sc).forEach(function (n) { (idx.sc[n] = idx.sc[n] || []).push(r); });
        OTHER.forEach(function (id) { (r[id] || []).forEach(function (s) { (idx[id][s] = idx[id][s] || []).push(r); }); });
        (r.psalms || []).forEach(function (p) { (idx.psalm[p.n] = idx.psalm[p.n] || []).push(r); });
      });
      return idx;
    });
  }
  function harmonyLinks(rows) {
    if (!rows || !rows.length) return "";
    var seen = {};
    return '<p class="harmony-links no-reftag">In the harmony: ' + rows.filter(function (r) { if (seen[r.id]) return false; seen[r.id] = 1; return true; }).map(function (r) {
      return '<a href="/harmony/' + esc(r.id) + '">' + esc(r.title) + "</a>";
    }).join(" · ") + "</p>";
  }

  var docPage = {};
  // Find in a document: mark every match, step through them with ‹ ›.
  function bindFind(bar, root) {
    var input = bar.querySelector("input"), count = bar.querySelector(".df-count"), hits = [], at = 0, timer = null;
    var clear = function () {
      root.querySelectorAll("mark.find").forEach(function (m) { var t = document.createTextNode(m.textContent); m.parentNode.replaceChild(t, m); t.parentNode.normalize(); });
      hits = []; at = 0;
    };
    var go = function (k) {
      if (!hits.length) return;
      hits.forEach(function (h) { h.classList.remove("cur"); });
      at = (k + hits.length) % hits.length;
      hits[at].classList.add("cur");
      var y = hits[at].getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 40;
      window.scrollTo(0, y);
      count.textContent = (at + 1) + " of " + hits.length;
    };
    var run = function () {
      clear();
      var q = input.value.trim();
      if (q.length < 2) { count.textContent = ""; return; }
      var re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.parentNode.closest(".doc-find, script") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
      var nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (n) {
        var t = n.nodeValue; re.lastIndex = 0; if (!re.test(t)) return;
        re.lastIndex = 0;
        var frag = document.createDocumentFragment(), last = 0, m;
        while ((m = re.exec(t))) {
          frag.appendChild(document.createTextNode(t.slice(last, m.index)));
          var mk = document.createElement("mark"); mk.className = "find"; mk.textContent = m[0]; frag.appendChild(mk); hits.push(mk);
          last = m.index + m[0].length;
        }
        frag.appendChild(document.createTextNode(t.slice(last)));
        n.parentNode.replaceChild(frag, n);
      });
      count.textContent = hits.length ? "" : "No matches";
      go(0);
    };
    input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(run, 300); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); clearTimeout(timer); if (hits.length) go(at + 1); else run(); input.blur(); } });
    bar.querySelector(".df-prev").addEventListener("click", function () { go(at - 1); });
    bar.querySelector(".df-next").addEventListener("click", function () { go(at + 1); });
  }
  function renderDoc(id, focus, standalone) {
    var meta = DOCS[id];
    var base = standalone ? "/" + SLUG[id] + "/" : "/doc/" + id + "/";
    var hl = standalone ? function () { return ""; } : harmonyLinks;
    if (!meta) return renderNotFound();
    setTitle(meta.title);
    app.innerHTML = '<p class="loading">Loading…</p>';
    return Promise.all([loadDoc(id), harmonyIndex()]).then(function (res) {
      var data = res[0], idx = res[1];
      var toc = "", body = "", pages = [];
      if (standalone) proofOverride = state.docProofs;
      var hasProofs = id === "wcf" || id === "lc" || id === "sc";
      if (id === "wcf") {
        toc = data.chapters.map(function (c, i) { return '<a href="' + base + 'ch' + (i + 1) + '">' + roman(i + 1) + ". " + esc(c.title.replace(/^Of /, "")) + "</a>"; }).join("");
        pages = data.chapters.map(function (c, i) {
          var ch = i + 1;
          return { label: roman(ch) + ". " + c.title, html: '<h2 id="ch' + ch + '">Chapter ' + roman(ch) + "<br><small>" + esc(c.title) + "</small></h2>" + hl(idx.wcf[ch]) +
            c.sections.map(function (s, j) { return wcfSection(data, ch, j + 1); }).join("") };
        });
      } else if (id === "lc" || id === "sc") {
        var step = id === "lc" ? 20 : 10;
        for (var a = 1; a <= data.questions.length; a += step) {
          toc += '<a href="' + base + id + "-" + a + '">Questions ' + a + "–" + Math.min(a + step - 1, data.questions.length) + "</a>";
        }
        var pstep = 10;
        data.questions.forEach(function (q, k) {
          var head = data.headings && data.headings[q.n] ? '<h2 class="cat-head">' + esc(data.headings[q.n]) + "</h2>" : "";
          if (k % pstep === 0) pages.push({ label: "Questions " + q.n + "–" + Math.min(q.n + pstep - 1, data.questions.length), html: "" });
          pages[pages.length - 1].html += head + qaBlock(id, data, q.n) + hl(idx[id][q.n]);
        });
      } else {
        toc = data.sections.map(function (s) { return '<a href="/doc/' + id + "/" + esc(s.id) + '">' + esc(s.heading) + "</a>"; }).join("");
        pages = data.sections.map(function (s) {
          return { label: s.heading, html: '<h2 id="' + esc(s.id) + '">' + esc(s.heading) + "</h2>" + harmonyLinks(idx[id][s.id]) +
            s.paragraphs.map(function (p) { return "<p>" + clean(p) + "</p>"; }).join("") };
        });
        if (data.source) pages[pages.length - 1].html += '<p class="essay-meta">Text: <a href="' + esc(data.source) + '" rel="noopener">' + esc(data.source.replace(/^https?:\/\//, "")) + "</a></p>";
      }
      proofOverride = null;
      // In the app, one chapter (or ten questions, or one section) at a time, with a chooser.
      var paged = IN_APP && id === "wcf" && pages.length > 1, cur = 0;
      if (paged) {
        if (focus) pages.forEach(function (pg, k) { if (pg.html.indexOf('id="' + focus + '"') >= 0) cur = k; });
        else if (docPage[id] != null) cur = Math.min(docPage[id], pages.length - 1);
        docPage[id] = cur;
        var chooser = '<label class="doc-pick"><span>' + (id === "wcf" ? "Chapter" : id === "lc" || id === "sc" ? "Questions" : "Section") + '</span><select class="doc-page">' +
          pages.map(function (pg, k) { return '<option value="' + k + '"' + (k === cur ? " selected" : "") + ">" + esc(pg.label) + "</option>"; }).join("") + "</select></label>";
        var pnav = '<div class="doc-pnav">' + (cur > 0 ? '<button type="button" data-pg="' + (cur - 1) + '">← ' + esc(pages[cur - 1].label) + "</button>" : "<span></span>") +
          (cur < pages.length - 1 ? '<button type="button" data-pg="' + (cur + 1) + '">' + esc(pages[cur + 1].label) + " →</button>" : "<span></span>") + "</div>";
        body = chooser + pages[cur].html + pnav;
      } else {
        body = pages.map(function (pg) { return pg.html; }).join("");
        // In the app: the catechisms jump to any question; the other documents can be searched.
        if (IN_APP && (id === "lc" || id === "sc")) {
          body = '<label class="doc-pick"><span>Jump to</span><select class="doc-jump"><option value="">Choose a question…</option>' +
            data.questions.map(function (q) { var t = plainAnswer(q.q); return '<option value="' + id + "-" + q.n + '">' + q.n + ". " + esc(t.length > 60 ? t.slice(0, 58) + "…" : t) + "</option>"; }).join("") +
            "</select></label>" + body;
        } else if (IN_APP) {
          body = '<div class="doc-find"><input type="search" placeholder="Search this document" aria-label="Search this document" enterkeyhint="search"><span class="df-count"></span><button type="button" class="df-prev" aria-label="Previous match">‹</button><button type="button" class="df-next" aria-label="Next match">›</button></div>' + body;
        }
      }
      var curProofs = standalone ? state.docProofs : state.proofs;
      var proofBar = hasProofs ? '<div class="tool doc-proofs">' + '<div class="toggle-proofs seg" role="group" aria-label="Proof texts">' + PROOF_MODES.map(function (m) { return '<button type="button" data-proofs="' + m.id + '" aria-pressed="' + (curProofs === m.id) + '">' + esc(m.label) + "</button>"; }).join("") + '</div><span class="tool-label">Proof Texts</span></div>' : "";
      app.innerHTML = '<div class="page-head"><p class="eyebrow"><a href="/">The Westminster Standards</a></p><h1>' + esc(meta.title) + "</h1></div>" +
        '<div class="doc-layout"><nav class="doc-toc" aria-label="Contents">' + toc + '</nav><article class="doc-body' + (hasProofs && curProofs === "off" ? " proofs-off" : "") + '">' + proofBar + body + "</article></div>";
      app.querySelectorAll("[data-proofs]").forEach(function (b) { b.addEventListener("click", function () { changeOption(standalone ? "docProofs" : "proofs", b.getAttribute("data-proofs")); }); });
      var goPage = function (k) { docPage[id] = +k; renderDoc(id, null, standalone).then(function () { window.scrollTo(0, 0); }); };
      var jump = app.querySelector(".doc-jump");
      if (jump) jump.addEventListener("change", function () { if (jump.value) scrollToId(jump.value); });
      var find = app.querySelector(".doc-find");
      if (find) bindFind(find, app.querySelector(".doc-body"));
      var pick = app.querySelector(".doc-page");
      if (pick) pick.addEventListener("change", function () { goPage(pick.value); });
      app.querySelectorAll("[data-pg]").forEach(function (b) { b.addEventListener("click", function () { goPage(b.getAttribute("data-pg")); }); });
      tagRefs(app);
      if (focus && !(paged && focus === "ch1")) scrollToId(focus); else window.scrollTo(0, 0);
    });
  }

  // ---------- Psalter ----------
  function renderPsalter(n) {
    if (IN_APP && !n) n = 23;
    setTitle(n ? "Psalm " + n : "The Psalter");
    var chosen = !!n;
    return Promise.all([load("psalter"), harmonyIndex(), musicJson("recommendations").catch(function () { return {}; })]).then(function (res) {
      var psalter = res[0], idx = res[1], recs = res[2];
      n = Math.min(Math.max(+n || 1, 1), psalter.length);
      var ps = psalter[n - 1];
      var grid = '<div class="psalm-grid">' + psalter.map(function (p) { return '<a href="/psalter/' + p.number + '"' + (p.number === n ? ' class="current" aria-current="page"' : "") + ">" + p.number + "</a>"; }).join("") + "</div>";
      var versions = ps.versions.map(function (v, i) {
        if (IN_APP && v.music && recs[v.music] && recs[v.music].length) return appVersionHtml(ps, v, i, recs[v.music]);
        return '<div class="psalm-version">' + (v.label ? '<p class="psalm-title">' + esc(v.label) + "</p>" : "") + (v.meter ? '<p class="psalm-meta">' + esc(v.meter) + "</p>" : "") + tuneBarHtml(v, i, recs[v.music], n) + psalmVersesHtml(ps, null, { version: i, whole: true }) + "</div>";
      }).join("");
      var uses = idx.psalm[n] ? '<div class="psalm-uses"><strong>Sung in the harmony with:</strong> ' + idx.psalm[n].map(function (r) { return '<a href="/harmony/' + esc(r.id) + '">' + esc(r.title) + "</a>"; }).join("") + "</div>" : "";
      var prev = n > 1 ? '<a href="/psalter/' + (n - 1) + '">← Psalm ' + (n - 1) + "</a>" : "<span></span>";
      var next = n < psalter.length ? '<a href="/psalter/' + (n + 1) + '">Psalm ' + (n + 1) + " →</a>" : "<span></span>";
      app.innerHTML = '<div class="page-head psalter-head"><p class="eyebrow">The Psalms of David in Metre · 1650</p><h1>The Scottish Psalter</h1><p class="lede">Allowed by the General Assembly of the Kirk of Scotland, and appointed to be sung in congregations and families.</p></div>' +
        '<div class="psalter-layout"><nav class="psalm-index" aria-label="Psalms"><details class="psalm-picker"' + (chosen ? "" : " open") + '><summary><span class="picker-current">Psalm ' + n + '</span><span class="picker-hint">Choose another psalm</span></summary>' + grid + "</details></nav>" +
        '<article class="psalm-page psalm no-reftag"><h2 class="psalm-h" style="margin-top:0">Psalm ' + n + "</h2>" + versions + uses + '<div class="psalm-nav">' + prev + next + "</div></article></div>";
      bindMusic(ps, n);
      if (window.scrollY > 300) window.scrollTo(0, 0);
      var openFirst = keepMusic; keepMusic = false;
      if (IN_APP) { bindAppPsalter(ps, n); return; }
      ps.versions.forEach(function (v, i) {
        var mine = myTune(n, i);
        if (!mine && openFirst && i === 0 && v.recIds && v.recIds.length) mine = { tune: v.recIds[0], from: 0, to: null };
        if (!mine || !v.recIds) return;
        var panel = app.querySelector('.music-panel[data-v="' + i + '"]');
        panel.state = { from: mine.from, to: mine.to, tune: mine.tune };
        app.querySelectorAll('.tune-chip[data-v="' + i + '"]').forEach(function (c) { c.classList.toggle("on", c.getAttribute("data-tune") === mine.tune); });
        openMusic(panel, ps, n, v, mine.tune, false, null, true);
      });
    });
  }

  // ---------- Psalm music (Integrated Psalter App, by Jonathan Levi) ----------
  var MUSIC_CREDIT = 'Psalm and Tune Integration from the <a href="https://alpha.psalterapp.com/" rel="noopener">Integrated Psalter App</a> by Jonathan Levi. Used with Permission.';
  var musicLib = null, musicFiles = {}, player = null, keepMusic = false;
  // In the app, redraw an open tune to fit when the phone turns.
  // The app tells the page the phone's real orientation (window.__orient), so an iPhone Duo opening up
  // (a wide screen held upright) is not taken for a turn sideways. On an iPad, where landscape is ordinary,
  // turning never changes full screen; a Full screen button is shown instead.
  var nativeLand = null, IS_PAD = document.documentElement.classList.contains("ipad");
  function isLand() { return nativeLand !== null ? nativeLand : window.innerWidth > window.innerHeight; }
  var fitTimer = null, lastLand = isLand();
  window.__orient = function (land, pad) {
    IS_PAD = !!pad;
    document.documentElement.classList.toggle("ipad", IS_PAD);
    nativeLand = !!land;
    followRotation();
  };
  // In the app, turning the phone sideways shows the open tune full screen; turning it upright again returns.
  // Only a change of orientation counts, so the bars hiding or showing does not toggle it again.
  function followRotation() {
    var land = isLand();
    if (land === lastLand) return;
    lastLand = land;
    if (IS_PAD) return;
    if (land) {
      var p = app.querySelector(".pv .music-panel:not([hidden])");
      if (p && p.redraw && !fullPanel) enterFull(p);
    } else if (fullPanel) exitFull();
  }
  window.addEventListener("resize", function () {
    if (!IN_APP) return;
    clearTimeout(fitTimer);
    fitTimer = setTimeout(function () {
      followRotation();
      app.querySelectorAll(".music-panel:not([hidden])").forEach(function (p) {
        p.fullTuned = false;
        if (p.wrapK && !fullPanel && p.redraw && Math.abs((p.drawnFor || 0) - p.querySelector(".score").clientWidth) > 8) p.redraw();
        else layoutFit(p);
      });
    }, 250);
  });
  function musicEngine() {
    if (!musicLib) musicLib = new Promise(function (ok, no) {
      var s = document.createElement("script");
      s.src = "/js/music.js?v=" + DATA_VERSION;
      s.onload = function () { ok(window.PsalmMusic); };
      s.onerror = function () { musicLib = null; no(new Error("music engine")); };
      document.head.appendChild(s);
    });
    return musicLib;
  }
  function musicJson(path) {
    if (!musicFiles[path]) musicFiles[path] = fetch("/music/" + path + ".json?v=" + DATA_VERSION).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).catch(function (e) { delete musicFiles[path]; throw e; });
    return musicFiles[path];
  }
  function tuneLabel(name) {
    return name.replace(/\s*<FCC>/, "").replace(/\s*<([^>]*)>/, " ($1)").replace(/\|/g, " / ");
  }
  // Jonathan Levi's recommendations: [label, tuneId] for the whole psalm, [label, tuneId, range] for some verses.
  function rangeLabel(r) {
    if (r.charAt(0) === "p") { var k = +r.slice(1); return "Verses " + (8 * k - 7) + "–" + 8 * k; }
    var m = r.split("-");
    if (m.length < 2) return "Verse " + r;
    return m[1] === "" ? "Verses " + m[0] + " to the end" : "Verses " + m[0] + "–" + m[1];
  }
  // ---- The app's psalm page: the words, then choose verses and a tune; Reset returns to the words ----
  function appVersionHtml(ps, v, i, recs) {
    v.recIds = []; v.recNames = {};
    recs.forEach(function (r) { if (!r[2] && !v.recNames[r[1]]) { v.recIds.push(r[1]); v.recNames[r[1]] = r[0]; } });
    recs.forEach(function (r) { if (!v.recNames[r[1]]) { v.recIds.push(r[1]); v.recNames[r[1]] = r[0]; } });
    return '<div class="psalm-version pv" data-v="' + i + '">' + (v.label ? '<p class="psalm-title">' + esc(v.label) + "</p>" : "") +
      // One slim bar: psalm, verses, tune, reset. Each opens its choices underneath.
      '<div class="pv-ctl"><div class="pv-bar">' +
        '<button type="button" class="pv-chip pv-pchip" aria-label="Choose a psalm">Psalm <b>' + ps.number + "</b></button>" +
        '<button type="button" class="pv-chip pv-vchip" aria-label="Choose verses"><b class="pv-vlabel">All verses</b></button>' +
        '<button type="button" class="pv-chip pv-tchip" aria-label="Choose a tune"><b class="pv-tlabel">Tune</b></button>' +
        '<button type="button" class="pv-reset" aria-label="Reset to the words" title="Reset">↺</button>' +
      "</div>" +
        '<div class="pv-pane pv-ppane" hidden></div>' +
        '<div class="pv-pane pv-verses" hidden><p class="pv-vhint"></p><div class="pv-vgrid"></div></div>' +
        '<div class="pv-pane pv-tunes" hidden><p class="pv-vhint pv-thint"></p><div class="pv-tbody"></div><button type="button" class="pv-mine" hidden></button></div>' +
      "</div>" +
      psalmVersesHtml(ps, null, { version: i, whole: true }) +
      '<div class="music-panel" data-v="' + i + '" hidden></div></div>';
  }
  function bindAppPsalter(ps, n) {
    // The psalm numbers move into the first bar; later versions of the same psalm drop the psalm button.
    var bars = app.querySelectorAll(".pv .pv-ctl"), pg = app.querySelector(".psalm-grid");
    bars.forEach(function (ctl, j) {
      var chip = ctl.querySelector(".pv-pchip"), pane = ctl.querySelector(".pv-ppane");
      if (j || !pg) { chip.remove(); pane.remove(); return; }
      pane.appendChild(pg);
    });
    // Each pane behaves like a fold: .open shows it and closes the others in its bar.
    bars.forEach(function (ctl) {
      var panes = ctl.querySelectorAll(".pv-pane"), chips = { "pv-ppane": ".pv-pchip", "pv-verses": ".pv-vchip", "pv-tunes": ".pv-tchip" };
      panes.forEach(function (p) {
        var chip = ctl.querySelector(chips[p.classList[1]]);
        Object.defineProperty(p, "open", {
          get: function () { return !p.hidden; },
          set: function (x) {
            if (!!x === !p.hidden) return;
            if (x) panes.forEach(function (o) { if (o !== p) o.open = false; });
            p.hidden = !x; if (chip) chip.classList.toggle("on", !!x);
            p.dispatchEvent(new Event("toggle"));
            // The row stays pinned while the psalm scrolls; bring an opened choice into view just beneath it.
            if (x) requestAnimationFrame(function () {
              var bar = ctl.querySelector(".pv-bar"), t = p.getBoundingClientRect().top - bar.getBoundingClientRect().bottom - 6;
              if (t < 0 || t > window.innerHeight / 2) window.scrollBy(0, t);
            });
          }
        });
        if (chip) chip.addEventListener("click", function () { p.open = !p.open; });
      });
    });
    Promise.all([musicEngine(), musicJson("tuneInfos")]).then(function (r) {
      var PM = r[0], infos = r[1];
      ps.versions.forEach(function (v, i) {
        var host = app.querySelector('.pv[data-v="' + i + '"]');
        if (!host) return;
        musicJson("psalms/" + v.music).then(function (psalm) {
          var ctl = host.querySelector(".pv-ctl"), panel = host.querySelector(".music-panel");
          var vbox = ctl.querySelector(".pv-verses"), grid = ctl.querySelector(".pv-vgrid"), vlabel = ctl.querySelector(".pv-vlabel"), vhint = ctl.querySelector(".pv-vhint"), tbox = ctl.querySelector(".pv-tunes"), tbody = ctl.querySelector(".pv-tbody"), tlabel = ctl.querySelector(".pv-tlabel"), thint = ctl.querySelector(".pv-thint");
          var mineBtn = ctl.querySelector(".pv-mine"), last = psalm.stanzas.length - 1;
          var st = panel.state = { from: 0, to: last, tune: null };
          var touched = false;
          var label = function (nm) { return esc(nm.replace(/b$/, "½").replace(/a$/, "")); };
          // One button per sung verse, five to a row. A tap sets where to begin, and the end follows
          // (six verses on, or the end of the psalm); a second tap further on sets where to end.
          // Every verse gets a button; a verse sung in the same block as another selects that block.
          var vv = function (nm, end) { var x = parseFloat(nm); if (/b$/.test(nm)) x += 0.5; if (end && /a$/.test(nm)) x -= 0.5; return x; };
          var spans = psalm.stanzaFromNames.map(function (nm, k) { return [Math.floor(vv(nm)), Math.ceil(vv(psalm.stanzaToNames[k], true))]; });
          var cells = [];
          for (var verse = 1; verse <= spans[last][1]; verse++) {
            for (var k = 0; k <= last; k++) if (spans[k][0] <= verse && verse <= spans[k][1]) { cells.push('<button type="button" data-k="' + k + '">' + verse + "</button>"); break; }
          }
          // Psalm 119 is chosen by its Hebrew letters, eight verses each.
          var HEB = ["Aleph", "Beth", "Gimel", "Daleth", "He", "Vau", "Zain", "Cheth", "Teth", "Jod", "Caph", "Lamed", "Mem", "Nun", "Samech", "Ain", "Pe", "Tzaddi", "Koph", "Resh", "Schin", "Tau"];
          var secs = null;
          if (n === 119) {
            var at = function (verse) { for (var k = 0; k <= last; k++) if (spans[k][0] <= verse && verse <= spans[k][1]) return k; return last; };
            secs = HEB.map(function (h, j) { return { name: h, a: j * 8 + 1, z: j * 8 + 8, from: at(j * 8 + 1), to: at(j * 8 + 8) }; });
            cells = secs.map(function (x, j) { return '<button type="button" class="heb" data-sec="' + j + '">' + x.name + " <small>" + x.a + "–" + x.z + "</small></button>"; });
            grid.classList.add("pv-heb");
          }
          grid.innerHTML = cells.join("");
          var picking = "begin";
          var fam = PM.metreType[psalm.metre];
          var others = Object.keys(infos).filter(function (k) { return PM.metreType[infos[k].metre] === fam && v.recIds.indexOf(k) < 0; })
            .sort(function (a, b) { return tuneLabel(infos[a].name).localeCompare(tuneLabel(infos[b].name)); });
          // Tunes as buttons: the recommended ones first; the rest of the metre behind "More tunes", with a search.
          var tname = function (k) { return v.recNames[k] || (infos[k] ? tuneLabel(infos[k].name) : k); };
          var tbtn = function (k) { return '<button type="button" data-t="' + esc(k) + '">' + esc(tname(k)) + "</button>"; };
          var mine0 = myTune(n, i);
          if (mine0 && !(infos[mine0.tune] || v.recNames[mine0.tune])) mine0 = null;
          tbody.innerHTML = (mine0 ? '<button type="button" class="pv-myquick">★ My tune: ' + esc(tname(mine0.tune)) + ", verses " + label(psalm.stanzaFromNames[Math.min(mine0.from, last)]) + "–" + label(psalm.stanzaToNames[Math.min(mine0.to, last)]) + "</button>" : "") +
            '<p class="pv-tsub">Recommended</p><div class="pv-tgrid">' + v.recIds.map(tbtn).join("") + "</div>" +
            (others.length ? '<button type="button" class="pv-tmore">More tunes in this metre (' + others.length + ") ▾</button>" +
              '<div class="pv-tother" hidden><input type="search" class="pv-tfind" placeholder="Search tunes" aria-label="Search tunes"><div class="pv-tgrid">' + others.map(tbtn).join("") + "</div></div>" : "");
          var more = tbody.querySelector(".pv-tmore");
          if (more) more.addEventListener("click", function () { var o = tbody.querySelector(".pv-tother"); o.hidden = !o.hidden; more.textContent = more.textContent.replace(/[▾▴]$/, o.hidden ? "▾" : "▴"); });
          var tfind = tbody.querySelector(".pv-tfind");
          if (tfind) tfind.addEventListener("input", function () {
            var q = tfind.value.trim().toLowerCase();
            tbody.querySelectorAll(".pv-tother [data-t]").forEach(function (b) { b.hidden = q && b.textContent.toLowerCase().indexOf(q) < 0; });
          });
          var verseVal = function (nm, end) { var x = parseFloat(nm); if (/b$/.test(nm)) x += 0.5; if (end && /a$/.test(nm)) x -= 0.5; return x; };
          var showText = function () {
            var lo = Math.floor(verseVal(psalm.stanzaFromNames[st.from])), hi = verseVal(psalm.stanzaToNames[st.to], true);
            host.querySelectorAll(".stanza").forEach(function (el) {
              el.hidden = +el.getAttribute("data-v1") < lo || +el.getAttribute("data-v0") > hi;
            });
          };
          var sync = function () {
            tlabel.textContent = st.tune ? tname(st.tune) : "Tune";
            thint.textContent = "Choose a tune to show the music";
            tbody.querySelectorAll("[data-t]").forEach(function (b) { b.classList.toggle("end", b.getAttribute("data-t") === st.tune); });
            grid.querySelectorAll("button").forEach(function (b) {
              if (secs) { var x = secs[+b.getAttribute("data-sec")]; b.classList.toggle("end", x.from >= st.from && x.to <= st.to && !(st.from === 0 && st.to === last)); return; }
              var k = +b.getAttribute("data-k");
              b.classList.toggle("in", k >= st.from && k <= st.to);
              b.classList.toggle("end", k === st.from || k === st.to);
            });
            var whole = st.from === 0 && st.to === last;
            var a = label(psalm.stanzaFromNames[st.from]), z = label(psalm.stanzaToNames[st.to]);
            vlabel.textContent = whole ? "All verses" : "Verses " + (a === z ? a : a + "–" + z);
            if (secs && !whole) {
              var on = secs.filter(function (x) { return x.from >= st.from && x.to <= st.to; });
              if (on.length) vlabel.textContent = on[0].name + (on.length > 1 ? "–" + on[on.length - 1].name : "");
            }
            vhint.textContent = secs ? "Choose a section" : picking === "end" ? "Now tap where to end" : "Tap where to begin";
            var m = myTune(n, i), same = m && st.tune && m.tune === st.tune && m.from === st.from && m.to === st.to;
            mineBtn.hidden = !st.tune;
            mineBtn.classList.toggle("on", !!same);
            mineBtn.textContent = same ? "★ My tune" : "☆ Save as my tune";
          };
          var closeMusic = function () { stopMusic(); panel.hidden = true; host.classList.remove("music-on"); };
          var show = function (reopen) {
            sync();
            if (!st.tune) { closeMusic(); showText(); return; }
            if (reopen || host.classList.contains("music-on") === false) openMusic(panel, ps, n, v, st.tune, false, null, true);
            else if (panel.redraw) panel.redraw();
          };
          grid.addEventListener("click", function (e) {
            var hb = e.target.closest("button[data-sec]");
            if (hb) {
              var x = secs[+hb.getAttribute("data-sec")];
              st.from = x.from; st.to = x.to; vbox.open = false; touched = true; show(); return;
            }
            var b = e.target.closest("button[data-k]"); if (!b) return;
            var k = +b.getAttribute("data-k");
            if (picking === "end" && k >= st.from) { st.to = k; picking = "begin"; vbox.open = false; }
            else { st.from = k; st.to = Math.min(last, k + 5); picking = "end"; }
            touched = true; show();
          });
          vbox.addEventListener("toggle", function () { if (!vbox.open) picking = "begin"; sync(); });
          tbox.addEventListener("toggle", function () { if (tbox.open) vbox.open = false; sync(); });
          vbox.addEventListener("toggle", function () { if (vbox.open) tbox.open = false; });
          tbody.addEventListener("click", function (e) {
            if (e.target.closest(".pv-myquick")) {
              st.tune = mine0.tune; st.from = Math.min(mine0.from, last); st.to = Math.min(Math.max(mine0.to, st.from), last); touched = true;
              tbox.open = false; show(true); return;
            }
            var b = e.target.closest("[data-t]"); if (!b) return;
            st.tune = b.getAttribute("data-t"); tbox.open = false; show(true);
          });
          ctl.querySelector(".pv-reset").addEventListener("click", function () {
            st.from = 0; st.to = last; st.tune = null; touched = false; picking = "begin"; vbox.open = false; tbox.open = false; show();
          });
          mineBtn.addEventListener("click", function () {
            var m = myTune(n, i), same = m && m.tune === st.tune && m.from === st.from && m.to === st.to;
            setMyTune(n, i, same ? null : { tune: st.tune, from: st.from, to: st.to });
            sync();
          });
          // The words come first; the music only when a tune is chosen.
          show();
        });
      });
    });
  }
  // "My tune": the tune and verses chosen for each psalm, remembered on this device.
  function myTune(n, i) { var all = store.get("myTunes", {}); return all[n + "." + i] || null; }
  function setMyTune(n, i, val) { var all = store.get("myTunes", {}); if (val) all[n + "." + i] = val; else delete all[n + "." + i]; store.set("myTunes", all); }
  function tuneBarHtml(v, i, recs, n) {
    if (!v.music || !recs || !recs.length) return "";
    var mine = n ? myTune(n, i) : null;
    v.recIds = []; v.recNames = {};
    recs.forEach(function (r) { if (!v.recNames[r[1]]) { v.recIds.push(r[1]); v.recNames[r[1]] = r[0]; } });
    var chip = function (r) {
      var star = mine && mine.tune === r[1] && !r[2] ? '<span class="mine-star" aria-label="your tune">★</span>' : "";
      return '<button type="button" class="tune-chip" data-v="' + i + '" data-tune="' + esc(r[1]) + '"' + (r[2] ? ' data-range="' + esc(r[2]) + '"' : "") + ">" + star + esc(r[0]) + "</button>";
    };
    var whole = recs.filter(function (r) { return !r[2]; });
    var groups = [], byRange = {};
    recs.forEach(function (r) {
      if (!r[2]) return;
      if (!byRange[r[2]]) { byRange[r[2]] = []; groups.push(r[2]); }
      byRange[r[2]].push(r);
    });
    var start = function (g) { return g.charAt(0) === "p" ? 8 * +g.slice(1) : parseFloat(g); };
    groups.sort(function (a, b) { return start(a) - start(b) || parseFloat(a.split("-")[1] || 999) - parseFloat(b.split("-")[1] || 999); });
    var html = '<div class="tune-bar"><span class="tune-bar-label">Sing to</span>' + whole.map(chip).join("") +
      '<button type="button" class="tune-chip tune-more" data-v="' + i + '">Other tunes…</button></div>';
    if (groups.length) html += '<details class="tune-verses"' + (whole.length ? "" : " open") + '><summary>Tunes for particular verses</summary>' +
      groups.map(function (g) { return '<div class="tune-group"><span class="tune-range">' + esc(rangeLabel(g)) + '</span><div class="tune-row">' + byRange[g].map(chip).join("") + "</div></div>"; }).join("") + "</details>";
    return html + '<div class="music-panel" data-v="' + i + '" hidden></div>';
  }
  // Turns a range such as "1-12", "6-", "16b-24" or "p3" into stanza positions.
  function stanzaRange(psalm, r) {
    var val = function (nm, end) { var x = parseFloat(nm); if (/b$/.test(nm)) x += 0.5; if (end && /a$/.test(nm)) x -= 0.5; return x; };
    var lo, hi;
    if (r.charAt(0) === "p") { lo = 8 * +r.slice(1) - 7; hi = 8 * +r.slice(1); }
    else {
      var m = r.split("-");
      lo = val(m[0]); hi = m.length < 2 ? lo : (m[1] === "" ? Infinity : val(m[1], true));
    }
    if (!(lo <= hi)) return null;
    var from = -1, to = -1;
    psalm.stanzaFromNames.forEach(function (nm, k) { if (from < 0 && val(nm) >= lo) from = k; });
    psalm.stanzaToNames.forEach(function (nm, k) { if (val(nm, true) <= hi) to = k; });
    return from >= 0 && to >= from ? [from, to] : null;
  }
  // ---- Full screen: only the music, in landscape ----
  var fullPanel = null, wakeLock = null;
  function enterFull(panel) {
    if (fullPanel) return;
    fullPanel = panel;
    var host = panel.closest(".psalm-version");
    host.classList.add("full-host");
    document.body.classList.add("music-full");
    host.scrollTop = 0;
    var root = document.documentElement;
    if (IN_APP) { panel.block = 0; panel.fullTuned = false; native({ type: "fullscreen", on: true }); setTimeout(function () { if (fullPanel === panel) panel.redraw(); }, 450); return; }
    // Real full screen and a landscape lock where the browser allows it (Android, iPad, desktop).
    // iPhone Safari allows neither, so CSS turns the music sideways while the phone is upright.
    var fs = root.requestFullscreen || root.webkitRequestFullscreen;
    if (fs && !/iPhone|iPod/.test(navigator.userAgent)) {
      try {
        var p = fs.call(root, { navigationUI: "hide" });
        if (p && p.then) p.then(function () {
          if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(function () {});
        }).catch(function () {});
      } catch (e) {}
    }
    // Keep the screen awake while singing.
    if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request("screen").then(function (l) { wakeLock = l; }).catch(function () {});
    setTimeout(function () { if (panel.redraw) panel.redraw(); }, 120);
  }
  function exitFull() {
    if (!fullPanel) return;
    var panel = fullPanel, host = panel.closest(".psalm-version");
    fullPanel = null;
    host.classList.remove("full-host");
    document.body.classList.remove("music-full");
    if (IN_APP) native({ type: "fullscreen", on: false });
    if (wakeLock) { try { wakeLock.release(); } catch (e) {} wakeLock = null; }
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
    var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} }
    setTimeout(function () {
      // Draw it again at the chosen music size for the upright screen.
      if (IN_APP) panel.fullStaff = null;
      if (panel.redraw) panel.redraw();
      var top = host.getBoundingClientRect().top + window.scrollY - (document.querySelector(".masthead") || { offsetHeight: 0 }).offsetHeight - 12;
      window.scrollTo(0, top);
    }, 120);
  }
  document.addEventListener("fullscreenchange", function () { if (!document.fullscreenElement && fullPanel) exitFull(); });
  document.addEventListener("webkitfullscreenchange", function () { if (!document.webkitFullscreenElement && fullPanel) exitFull(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && fullPanel) exitFull(); });
  document.addEventListener("visibilitychange", function () {
    if (fullPanel && document.visibilityState === "visible" && navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request("screen").then(function (l) { wakeLock = l; }).catch(function () {});
  });

  function stopMusic() {
    if (!player) return;
    try { player.synth.stop(); } catch (e) {}
    try { player.timer.stop(); } catch (e) {}
    if (player.btn) { player.btn.textContent = "Play"; player.btn.removeAttribute("data-state"); }
    player.el.querySelectorAll(".playing").forEach(function (x) { x.classList.remove("playing"); });
    player = null;
  }
  function bindMusic(ps, n) {
    app.querySelectorAll(".tune-chip").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = +b.getAttribute("data-v"), v = ps.versions[i];
        var panel = app.querySelector('.music-panel[data-v="' + i + '"]');
        var id = b.getAttribute("data-tune") || (panel.state && panel.state.tune) || v.recIds[0];
        app.querySelectorAll('.tune-chip[data-v="' + i + '"]').forEach(function (c) { c.classList.toggle("on", c === b); });
        openMusic(panel, ps, n, v, id, b.classList.contains("tune-more"), b.getAttribute("data-range"));
      });
    });
  }
  function openMusic(panel, ps, n, v, tuneId, focusPicker, range, quiet) {
    stopMusic();
    var host = panel.closest(".psalm-version"), wasOpen = host.classList.contains("music-on");
    panel.hidden = false;
    host.classList.add("music-on");
    var toHost = function () {
      var top = host.getBoundingClientRect().top + window.scrollY - (document.querySelector(".masthead") || { offsetHeight: 0 }).offsetHeight - 12;
      if (Math.abs(window.scrollY - top) > 4) window.scrollTo(0, top);
    };
    if (!wasOpen && !quiet) toHost();
    var st = panel.state || (panel.state = { from: 0, to: null });
    st.tune = tuneId;
    if (!panel.firstChild) panel.innerHTML = '<p class="music-loading">Loading the music…</p>';
    Promise.all([musicEngine(), musicJson("psalms/" + v.music), musicJson("tuneInfos")]).then(function (r) {
      var PM = r[0], psalm = r[1], infos = r[2];
      var span = range ? stanzaRange(psalm, range) : null;
      if (span) { st.from = span[0]; st.to = span[1]; }
      else if (st.to === null) st.to = Math.min(psalm.stanzas.length - 1, 5);
      st.to = Math.min(st.to, psalm.stanzas.length - 1); st.from = Math.min(st.from, st.to);
      var vi = +panel.getAttribute("data-v");
      var fam = PM.metreType[psalm.metre];
      var others = Object.keys(infos).filter(function (k) { return PM.metreType[infos[k].metre] === fam && v.recIds.indexOf(k) < 0; })
        .sort(function (a, b) { return tuneLabel(infos[a].name).localeCompare(tuneLabel(infos[b].name)); });
      var opt = function (k, label) { return '<option value="' + esc(k) + '"' + (k === st.tune ? " selected" : "") + ">" + esc(label) + "</option>"; };
      var stanzaOpts = function (names, sel) { return names.map(function (nm, k) { return '<option value="' + k + '"' + (k === sel ? " selected" : "") + ">" + esc(nm.replace(/b$/, "½").replace(/a$/, "")) + "</option>"; }).join(""); };
      panel.innerHTML =
        '<div class="m-row"><button type="button" class="m-back">← Back to the words</button><button type="button" class="m-mine"></button></div>' +
        '<div class="music-tools">' +
          '<span class="m-name">Psalm ' + n + '</span>' +
          (IN_APP ? '<label class="m-psalm-l">Psalm <select class="m-psalm">' + Array.apply(null, Array(150)).map(function (x, k) { return '<option value="' + (k + 1) + '"' + (k + 1 === n ? " selected" : "") + ">" + (k + 1) + "</option>"; }).join("") + "</select></label>" : "") +
          '<label class="m-tune-l">Tune <select class="m-tune"><optgroup label="Recommended">' + v.recIds.map(function (k) { return opt(k, v.recNames[k]); }).join("") + "</optgroup>" +
            (others.length ? '<optgroup label="Other tunes in this metre">' + others.map(function (k) { return opt(k, tuneLabel(infos[k].name)); }).join("") + "</optgroup>" : "") + "</select></label>" +
          '<label class="m-verses-l">Verses <select class="m-from">' + stanzaOpts(psalm.stanzaFromNames, st.from) + '</select> to <select class="m-to">' + stanzaOpts(psalm.stanzaToNames, st.to) + "</select></label>" +
          (IN_APP ? '<span class="m-blocks"><button type="button" class="m-prev" aria-label="Previous line">‹</button><span class="m-bn"></span><button type="button" class="m-next" aria-label="Next line">›</button></span>' : "") +
          '<span class="music-btns"><button type="button" class="m-play">Play</button><button type="button" class="m-print">Print</button><button type="button" class="m-full">Full screen</button><button type="button" class="m-exit" aria-label="Exit full screen">Exit full screen</button></span>' +
        "</div>" +
        '<div class="score" role="img" aria-label="Music for Psalm ' + n + '"><p class="music-loading">Loading the music…</p></div>' +
        '<p class="music-credit">' + MUSIC_CREDIT + "</p>";
      if (focusPicker) panel.querySelector(".m-tune").focus();
      var redraw = function () { stopMusic(); return drawScore(panel, PM, psalm, infos, ps, n, v); };
      if (!wasOpen && !quiet) requestAnimationFrame(toHost);
      panel.redraw = redraw;
      var mineBtn = panel.querySelector(".m-mine");
      var showMine = function () {
        var m = myTune(n, vi), same = m && m.tune === st.tune && m.from === st.from && m.to === st.to;
        mineBtn.classList.toggle("on", !!same);
        mineBtn.textContent = same ? "★ My tune" : m ? "☆ Make this my tune" : "☆ Set as my tune";
        mineBtn.title = same ? "Tap to forget this choice" : "Remember this tune and these verses for Psalm " + n;
      };
      showMine();
      mineBtn.addEventListener("click", function () {
        var m = myTune(n, vi), same = m && m.tune === st.tune && m.from === st.from && m.to === st.to;
        setMyTune(n, vi, same ? null : { tune: st.tune, from: st.from, to: st.to });
        app.querySelectorAll('.tune-chip[data-v="' + vi + '"]').forEach(function (c) {
          var star = c.querySelector(".mine-star"); if (star) star.remove();
          if (!same && c.getAttribute("data-tune") === st.tune && !c.getAttribute("data-range")) c.insertAdjacentHTML("afterbegin", '<span class="mine-star" aria-label="your tune">★</span>');
        });
        showMine();
      });
      panel.wideDraw = function () { stopMusic(); return drawScore(panel, PM, psalm, infos, ps, n, v, true); };
      panel.querySelector(".m-tune").addEventListener("change", function (e) {
        st.tune = e.target.value;
        app.querySelectorAll('.tune-chip[data-v="' + panel.getAttribute("data-v") + '"]').forEach(function (c) { c.classList.toggle("on", c.getAttribute("data-tune") === st.tune); });
        showMine(); redraw();
      });
      panel.querySelector(".m-from").addEventListener("change", function (e) { st.from = +e.target.value; if (st.to < st.from) { st.to = st.from; panel.querySelector(".m-to").value = st.to; } showMine(); redraw(); });
      panel.querySelector(".m-to").addEventListener("change", function (e) { st.to = +e.target.value; if (st.from > st.to) { st.from = st.to; panel.querySelector(".m-from").value = st.from; } showMine(); redraw(); });
      panel.querySelector(".m-back").addEventListener("click", function () {
        stopMusic(); panel.hidden = true;
        var host = panel.closest(".psalm-version");
        host.classList.remove("music-on");
        app.querySelectorAll('.tune-chip[data-v="' + panel.getAttribute("data-v") + '"]').forEach(function (c) { c.classList.remove("on"); });
        var top = host.getBoundingClientRect().top + window.scrollY - (document.querySelector(".masthead") || { offsetHeight: 0 }).offsetHeight - 12;
        if (window.scrollY > top) window.scrollTo(0, top);
      });
      panel.querySelector(".m-print").addEventListener("click", function () { printMusic(panel); });
      if (IN_APP) {
        var step = function (d) { panel.block = (panel.block || 0) + d; layoutFit(panel); };
        panel.querySelector(".m-prev").addEventListener("click", function () { step(-1); });
        panel.querySelector(".m-next").addEventListener("click", function () { step(1); });
        // In full screen a long tune comes in halves: swipe, or tap the right or left of the music.
        var sc = panel.querySelector(".score"), sx = null, swiped = false;
        var paged = function () { return document.body.classList.contains("music-full") && panel.classList.contains("blocks"); };
        sc.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; swiped = false; }, { passive: true });
        sc.addEventListener("touchend", function (e) {
          if (sx === null || !paged()) return;
          var dx = e.changedTouches[0].clientX - sx; sx = null;
          if (Math.abs(dx) > 40) { swiped = true; step(dx < 0 ? 1 : -1); }
        });
        sc.addEventListener("click", function (e) {
          if (swiped) { swiped = false; return; }
          if (!paged()) return;
          var r = this.getBoundingClientRect();
          step(e.clientX > r.left + r.width / 2 ? 1 : -1);
        });
      }
      var psSel = panel.querySelector(".m-psalm");
      if (psSel) psSel.addEventListener("change", function () { stopMusic(); keepMusic = true; navigate("/psalter/" + psSel.value); });
      panel.querySelector(".m-full").addEventListener("click", function () { enterFull(panel); });
      panel.querySelector(".m-exit").addEventListener("click", function () { exitFull(); });
      panel.querySelector(".m-play").addEventListener("click", function (e) { togglePlay(panel, e.target); });
      var nameIt = function () { panel.querySelector(".m-name").innerHTML = "<b><i>Psalm </i>" + n + "</b> <span>" + esc(v.recNames[st.tune] || tuneLabel(infos[st.tune].name)) + "</span>"; };
      nameIt();
      panel.querySelector(".m-tune").addEventListener("change", nameIt);
      redraw().then(function () { if (!wasOpen && !quiet) toHost(); });
    }).catch(function () {
      panel.innerHTML = '<p class="music-loading">The music could not be loaded. Check your connection and try again.</p>';
    });
  }
  function drawScore(panel, PM, psalm, infos, ps, n, v, wide) {
    var st = panel.state, box = panel.querySelector(".score");
    var narrow = !wide && !document.body.classList.contains("music-full") && box.clientWidth > 0 && box.clientWidth < 560;
    panel.narrow = narrow;
    var fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('16px "EB Garamond"'), document.fonts.load('italic 16px "EB Garamond"'), document.fonts.load('12px Inter')]).catch(function () {}) : Promise.resolve();
    return Promise.all([musicJson("tunes/" + st.tune), fonts]).then(function (r) {
      if (panel.state.tune !== st.tune) return;
      var tune = JSON.parse(JSON.stringify(r[0]));
      tune.title = v.recNames[st.tune] || tuneLabel(infos[st.tune].name);
      var p = JSON.parse(JSON.stringify(psalm));
      p.stanzaFrom = st.from; p.stanzaTo = st.to;
      var title = "Psalm " + n + (ps.versions.length > 1 ? " (" + (v.label || "Version " + (+panel.getAttribute("data-v") + 1)) + ")" : "");
      var abc = PM.buildAbc(tune, p, title, {});
      var fit = IN_APP && !wide;
      if (fit) {
        // In the app the tune's name shows in the controls, so the score drops its heading to fit the screen.
        var k = abc.indexOf("\nK:");
        abc = abc.slice(0, k).replace(/^[TPCO]:.*$\n?/gm, "") + abc.slice(k);
      }
      abc = abc.replace(/^X:1\n/, 'X:1\n%%titlefont "EB Garamond" 24\n%%subtitlefont "EB Garamond" 17\n%%composerfont "EB Garamond" italic 14\n%%partsfont Inter 11\n%%vocalfont "EB Garamond" ' + (fit ? 17 : narrow ? 14 : 15) + '\n%%annotationfont "EB Garamond" 14\n');
      var notes = Math.max.apply(null, tune.systems.map(function (sy) { return (String(sy.s).replace(/![^!]*!/g, "").match(/[A-Ga-g]/g) || []).length; }));
      var draw = function (opts) {
        var vis = null;
        opts.visualObjOut = function (o) { vis = o; };
        var svg = PM.renderAbc(abc, opts);
        var w = +svg.getAttribute("width"), h = +svg.getAttribute("height");
        if (w && h) { svg.setAttribute("viewBox", "0 0 " + w + " " + h); svg.removeAttribute("width"); svg.removeAttribute("height"); }
        svg.setAttribute("aria-hidden", "true");
        return { svg: svg, vis: vis, w: w, h: h };
      };
      var out;
      if (fit) {
        // In the app each line of music holds one block: two lines of the psalm, half of a common-metre tune.
        // The tune's own lines: two for a common-metre tune, four for a double one.
        var ph = systemBreaks(tune);
        if (!ph.length) ph = phraseBreaks(tune, 99).filter(function (b, i) { return i % 2 === 1; });
        var full = document.body.classList.contains("music-full"), k = MUSIC_SCALE[store.get("musicSize", "m")];
        panel.wrapK = !full && k ? k : null;
        if (panel.wrapK) {
          // Bigger music: draw it on a narrower staff, so it wraps onto more lines (even mid-phrase),
          // then show that staff across the whole width of the screen.
          var room = Math.max(240, box.clientWidth - 4);
          panel.drawnFor = box.clientWidth;
          out = draw({ staffWidth: Math.round(room / k) - 30, abcjsRender: { wrap: { minSpacing: 0.9, maxSpacing: 1.8 } } });
        } else out = draw({ staffWidth: (full && panel.fullStaff) || 600, abcjsRender: { lineBreaks: [ph] } });
        box.classList.add("fit");
      } else {
        box.classList.remove("fit");
        out = draw(narrow ? { staffWidth: 450, abcjsRender: { lineBreaks: [phraseBreaks(tune)] } }
          : { staffWidth: Math.min(1400, Math.max(820, notes * 60, wide ? 0 : box.clientWidth - 40)) });
      }
      box.innerHTML = ""; box.appendChild(out.svg);
      panel.visual = out.vis;
      if (fit) { panel.svgSize = { w: out.w, h: out.h }; panel.bands = null; panel.block = 0; layoutFit(panel); }
      else panel.svgSize = null;
    }).catch(function () { box.innerHTML = '<p class="music-loading">This tune could not be loaded.</p>'; });
  }
  // The vertical extent of each line of music, in the score's own units.
  function scoreBands(svg, S) {
    var sr = svg.getBoundingClientRect(), k = S.h / (sr.height || 1), lines = [];
    for (var i = 0; i < 40; i++) {
      var c = ".abcjs-l" + i, els = svg.querySelectorAll(c + ".abcjs-staff, " + c + ".abcjs-note, " + c + ".abcjs-lyric, " + c + ".abcjs-stem, " + c + ".abcjs-ledger");
      if (!els.length) break;
      var top = Infinity, bot = -Infinity;
      els.forEach(function (el) { var r = el.getBoundingClientRect(); if (!r.height && !r.width) return; top = Math.min(top, r.top); bot = Math.max(bot, r.bottom); });
      if (top < bot) lines.push([(top - sr.top) * k, (bot - sr.top) * k]);
    }
    return lines.map(function (l, i) {
      var a = i ? (lines[i - 1][1] + l[0]) / 2 : Math.max(0, l[0] - 8);
      var b = i < lines.length - 1 ? (l[1] + lines[i + 1][0]) / 2 : Math.min(S.h, l[1] + 8);
      return [a, b];
    });
  }
  // Size the score: the whole tune across the width, or in full screen one line at a time, as large as fits.
  function layoutFit(panel) {
    var box = panel.querySelector(".score"), svg = box && box.querySelector("svg"), S = panel.svgSize;
    if (!svg || !S) return;
    var full = document.body.classList.contains("music-full"), room = fitRoom(panel, box);
    svg.setAttribute("viewBox", "0 0 " + S.w + " " + S.h);
    svg.removeAttribute("preserveAspectRatio"); svg.style.height = "";
    svg.style.width = Math.floor(panel.wrapK && !full ? room.w : S.w * Math.min(room.w / S.w, 1.15)) + "px";
    if (!panel.bands) panel.bands = scoreBands(svg, S);
    // Full screen shows two lines at a time: a common-metre tune whole, a double tune in two halves.
    var bands = panel.bands, n = Math.ceil(bands.length / 2), nav = panel.querySelector(".m-blocks");
    panel.classList.toggle("blocks", full && n > 1);
    if (full) {
      var k = panel.block = Math.max(0, Math.min(panel.block || 0, n - 1));
      var top = bands.length ? bands[2 * k][0] : 0, bot = bands.length ? bands[Math.min(2 * k + 1, bands.length - 1)][1] : S.h, bh = bot - top;
      // Fill the screen: when the music is wider than the screen's shape, draw it narrower (and so taller), once.
      if ((panel.fullTuned || 0) < 3 && panel.redraw) {
        panel.fullTuned = (panel.fullTuned || 0) + 1;
        var sw = panel.fullStaff || 600, want = Math.max(380, Math.min(1100, Math.round(sw * (room.w * bh / room.h) / S.w)));
        if (Math.abs(want - sw) / sw > 0.04) { panel.fullStaff = want; panel.redraw(); return; }
        panel.fullTuned = 3;
      }
      svg.setAttribute("viewBox", "0 " + top + " " + S.w + " " + bh);
      // As large as fits, then stretched sideways (up to a third wider) to use the width of the screen.
      var sc = Math.min(room.w / S.w, room.h / bh), sx = Math.min(room.w / S.w, sc * 1.35);
      svg.setAttribute("preserveAspectRatio", "none");
      svg.style.width = Math.floor(S.w * sx) + "px";
      svg.style.height = Math.floor(bh * sc) + "px";
      if (nav) {
        nav.querySelector(".m-bn").textContent = (k + 1) + " of " + n;
        nav.querySelector(".m-prev").disabled = k === 0;
        nav.querySelector(".m-next").disabled = k === n - 1;
      }
    }
  }
  // The space the score may fill without scrolling: the screen below the controls,
  // less the app's tab bar when not in full screen.
  function fitRoom(panel, box) {
    var full = document.body.classList.contains("music-full");
    var host = panel.closest(".psalm-version");
    var above = box.getBoundingClientRect().top - (full ? host.getBoundingClientRect().top - host.scrollTop : host.getBoundingClientRect().top);
    var probe = document.createElement("div");
    probe.style.cssText = "position:fixed;bottom:0;height:env(safe-area-inset-bottom);visibility:hidden";
    document.body.appendChild(probe);
    var inset = probe.offsetHeight; probe.remove();
    // Not in full screen, the app's floating tab bar covers the bottom of the page.
    var h = window.innerHeight - above - (full ? 14 : Math.max(inset, 34) + 116);
    return { w: Math.max(200, box.clientWidth - 4), h: Math.max(220, h) };
  }
  // The last bar of each of the tune's own lines, except the final one.
  function systemBreaks(tune) {
    var out = [], m = -1;
    tune.systems.forEach(function (sy, i) {
      var s = String(sy.s).replace(/![^!]*!|"[^"]*"/g, ""), re = /\|\]|\|\||\[\||\|:|:\||::|\|/g, last = 0, x;
      while ((x = re.exec(s))) { if (/[A-Ga-gz]/.test(s.slice(last, x.index))) m++; last = re.lastIndex; }
      if (/[A-Ga-gz]/.test(s.slice(last))) m++;
      if (i < tune.systems.length - 1) out.push(m);
    });
    return out;
  }
  // On phones each line of music holds one line of the psalm: break after every phrase mark (||),
  // and split any line that would still be long.
  function phraseBreaks(tune, maxBars) {
    maxBars = maxBars || 5;
    var ends = [], m = -1;
    tune.systems.forEach(function (sy) {
      var s = String(sy.s).replace(/![^!]*!|"[^"]*"/g, ""), re = /\|\]|\|\||\[\||\|:|:\||::|\|/g, last = 0, x;
      while ((x = re.exec(s))) {
        if (/[A-Ga-gz]/.test(s.slice(last, x.index))) { m++; if (x[0] === "||" || x[0] === "|]") ends.push(m); }
        last = re.lastIndex;
      }
    });
    var out = [], prev = -1;
    ends.filter(function (b) { return b < m; }).concat([m]).forEach(function (b) {
      if (b - prev > maxBars) out.push(prev + Math.ceil((b - prev) / 2));
      if (b < m) out.push(b);
      prev = b;
    });
    return out;
  }
  var audioCtx = null;
  function togglePlay(panel, btn) {
    if (player && player.panel === panel) { stopMusic(); return; }
    stopMusic();
    var ABCJS = window.ABCJS;
    if (!panel.visual || !ABCJS || !ABCJS.synth.supportsAudio()) { btn.textContent = "Audio unavailable"; return; }
    // One shared audio context: phones allow only a few per page.
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx || audioCtx.state === "closed") audioCtx = new AC();
    var ctx = audioCtx; if (ctx.resume) ctx.resume();
    var el = panel.querySelector(".score");
    var lit = [];
    var timer = new ABCJS.TimingCallbacks(panel.visual, {
      eventCallback: function (ev) {
        lit.forEach(function (x) { x.classList.remove("playing"); }); lit = [];
        if (!ev) { stopMusic(); return; }
        (ev.elements || []).forEach(function (g) { g.forEach(function (x) { if (x.tagName !== "text") { x.classList.add("playing"); lit.push(x); } }); });
        if (panel.bands && panel.classList.contains("blocks") && lit[0]) {
          var m = /abcjs-l(\d+)/.exec(lit[0].getAttribute("class") || "");
          if (m && Math.floor(+m[1] / 2) !== panel.block) { panel.block = Math.floor(+m[1] / 2); layoutFit(panel); }
        }
      }
    });
    var synth = new ABCJS.synth.CreateSynth();
    player = { panel: panel, el: el, synth: synth, timer: timer, btn: btn };
    btn.textContent = "Loading…"; btn.setAttribute("data-state", "loading");
    synth.init({ visualObj: panel.visual, audioContext: ctx, millisecondsPerMeasure: panel.visual.millisecondsPerMeasure(), options: IN_APP ? { program: 19, soundFontUrl: "/sound/" } : { program: 19 } })
      .then(function () { return synth.prime(); })
      .then(function () {
        if (!player || player.synth !== synth) return;
        btn.textContent = "Stop"; btn.setAttribute("data-state", "playing"); synth.start(); timer.start();
      }).catch(function () { if (player && player.synth === synth) { stopMusic(); btn.textContent = "Audio unavailable"; } });
  }
  function printMusic(panel) {
    stopMusic();
    var host = panel.closest(".psalm-version");
    var wasNarrow = panel.narrow || IN_APP;
    var done = function () {
      window.removeEventListener("afterprint", done);
      document.body.classList.remove("printing-music");
      host.classList.remove("print-host");
      if (wasNarrow && panel.redraw) panel.redraw();
    };
    // Print the full-width layout even from a phone.
    (wasNarrow && panel.wideDraw ? panel.wideDraw() : Promise.resolve()).then(function () {
      document.body.classList.add("printing-music");
      host.classList.add("print-host");
      if (IN_APP) { window.__afterPrint = done; native({ type: "print", title: document.title }); return; }
      window.addEventListener("afterprint", done);
      window.print();
    });
  }
  var musicResize = null;
  window.addEventListener("resize", function () {
    clearTimeout(musicResize);
    musicResize = setTimeout(function () {
      if (IN_APP || document.body.classList.contains("printing-music")) return;
      app.querySelectorAll(".music-panel:not([hidden])").forEach(function (p) {
        var box = p.querySelector(".score");
        if (p.redraw && box && (box.clientWidth < 560) !== !!p.narrow) p.redraw();
      });
    }, 250);
  });

  // ---------- Essays ----------
  function renderEssay(key) {
    var meta = !IN_APP && ESSAYS[key]; if (!meta) return Promise.resolve(renderNotFound());
    return load(meta.file).then(function (d) {
      setTitle(d.title);
      var toc = d.sections.filter(function (s) { return s.heading; }).map(function (s) { return '<a href="/essay/' + key + "/" + esc(s.id) + '">' + esc(s.heading) + "</a>"; }).join("");
      var body = d.sections.map(function (s) {
        var bq = s.blockquote_indices || [];
        return (s.heading ? '<h2 id="' + esc(s.id) + '">' + esc(s.heading) + "</h2>" : "") + s.paragraphs.map(function (p, i) {
          var inner = "<p>" + linkFootnotes(clean(p)) + "</p>";
          return bq.indexOf(i) >= 0 ? "<blockquote>" + inner + "</blockquote>" : inner;
        }).join("");
      }).join("");
      var notes = (d.footnotes && d.footnotes.length) ? '<section class="footnotes"><h2>Notes</h2><ol>' + d.footnotes.map(function (f) { return '<li id="note-' + f.n + '" value="' + f.n + '">' + clean(f.html) + "</li>"; }).join("") + "</ol></section>" : "";
      app.innerHTML = '<div class="page-head"><p class="eyebrow">' + esc(meta.eyebrow) + "</p><h1>" + esc(d.title) + '</h1><p class="essay-meta">' + esc(d.author || "") + (d.publication ? " · " + esc(d.publication) : "") + (d.presented ? " · " + esc(d.presented) : "") + "</p></div>" +
        '<p class="permission prose">Reproduced with permission. Source: <a href="' + esc(d.source) + '" rel="noopener">' + esc(String(d.source).replace(/^https?:\/\//, "")) + "</a></p>" +
        '<div class="doc-layout"><nav class="doc-toc" aria-label="Contents">' + toc + '</nav><article class="doc-body">' + body + notes + authorNote(d) + "</article></div>";
      tagRefs(app);
    });
  }
  function authorNote(d) { return d.author_note ? '<p class="essay-meta prose" style="margin-top:2rem"><em>' + esc(d.author_note) + "</em></p>" : ""; }
  function linkFootnotes(html) {
    return html.replace(/<sup>(\d+)<\/sup>/g, '<sup><a href="#" data-note="$1">$1</a></sup>');
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-note]");
    if (!a) return; e.preventDefault(); scrollToId("note-" + a.getAttribute("data-note"));
  });

  // ---------- Search ----------
  function renderSearch(q) {
    setTitle("Search");
    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    app.innerHTML = '<p class="loading">Searching…</p>';
    var ids = Object.keys(DOCS);
    return Promise.all(ids.map(function (id) { return loadDoc(id).catch(function () { return null; }); }).concat([load("psalter").catch(function () { return null; })])).then(function (res) {
      var hits = [];
      function test(text) { var t = text.toLowerCase(); return words.every(function (w) { return t.indexOf(w) >= 0; }); }
      function strip(t) { return t.replace(/\{\{fn:\d+\}\}/g, ""); }
      ids.forEach(function (id, i) {
        var d = res[i]; if (!d) return;
        if (id === "wcf") d.chapters.forEach(function (c, ci) { c.sections.forEach(function (s, si) { var t = strip(s.text); if (test(t)) hits.push({ doc: DOCS[id].short, where: roman(ci + 1) + "." + s.roman + " " + c.title, text: t, href: "/doc/wcf/wcf-" + (ci + 1) + "-" + (si + 1) }); }); });
        else if (d.questions) d.questions.forEach(function (x) { var t = strip(x.q + " " + x.a); if (test(t)) hits.push({ doc: DOCS[id].short, where: "Q. " + x.n, text: t, href: "/doc/" + id + "/" + id + "-" + x.n }); });
        else d.sections.forEach(function (s) { s.paragraphs.forEach(function (p) { var t = stripTags(p); if (test(t)) hits.push({ doc: DOCS[id].short, where: s.heading, text: t, href: "/doc/" + id + "/" + s.id }); }); });
      });
      var psalter = res[ids.length];
      if (psalter) psalter.forEach(function (ps) { ps.versions.forEach(function (v) { v.verses.forEach(function (vv) { var t = vv.lines.join(" "); if (test(t)) hits.push({ doc: "Psalter", where: "Psalm " + ps.number + ":" + vv.n, text: t, href: "/psalter/" + ps.number }); }); }); });
      function mark(t) {
        var s = esc(t);
        words.forEach(function (w) { s = s.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>"); });
        return s;
      }
      app.innerHTML = '<div class="page-head"><p class="eyebrow">Search</p><h1>“' + esc(q) + '”</h1><p class="lede">' + hits.length + " result" + (hits.length === 1 ? "" : "s") + '</p></div><form class="search" id="search-form" style="margin:0 0 1.5rem"><input type="search" name="q" value="' + esc(q) + '" aria-label="Search the Standards"></form><div class="search-results prose">' +
        hits.slice(0, 300).map(function (x) { return '<div class="hit"><div class="hit-doc">' + esc(x.doc) + " · " + esc(x.where) + '</div><a href="' + x.href + '" class="no-reftag" style="color:inherit;text-decoration:none">' + mark(x.text.length > 420 ? x.text.slice(0, 420) + "…" : x.text) + "</a></div>"; }).join("") + "</div>";
      var sf = document.getElementById("search-form");
      sf.addEventListener("submit", function (e) { e.preventDefault(); var v = sf.q.value.trim(); if (v) navigate("/search/" + encodeURIComponent(v) + "/"); });
    });
  }

  // ---------- Home ----------
  var PRC_NOTE = "<p>This site has been prepared to serve the Presbyterian Reformed Church and other like-minded denominations who hold to the Westminster Standards as their subordinate standards, that ministers, elders, families, and all who love the reformed faith may have the whole of these documents in one place, read together, proved from the Scriptures, and sung in the Psalms.</p>" +
    '<p class="find-congregation">To find a congregation, visit <a href="https://presbyterianreformed.org" rel="noopener">presbyterianreformed.org</a>.</p>';
  function renderHome() {
    setTitle("");
    var cards = [
      ["/harmony", "The Harmony", "The Confession, Catechisms, Form of Government, Directories, and Sum of Saving Knowledge set side by side under each head of doctrine."],
      ["/doc/wcf", "The Documents", "Read each of the Standards on its own, with the Scripture proofs in the King James Version."],
      ["/psalter", "The Psalter", "The Psalms of David in Metre, appointed by the Church of Scotland in 1650 to be sung in congregations and families."],
      ["/memory", "Catechism Memory", "Learn the Shorter or Larger Catechism together as a family, and see where each person is."],
      ["/essay/gebbie", "Experimental Religion", "Douglas Gebbie on the call to faith, to assurance, and to self-examination in the Westminster Standards."],
      ["/essay/murray", "Psalmody", "The Minority Report of John Murray and William Young on song in the public worship of God (1947)."]
    ].filter(function (c) { return !(IN_APP && /^\/essay\//.test(c[0])); }).map(function (c) { return '<a class="home-card" href="' + c[0] + '"><span class="home-card-title">' + c[1] + '</span><span class="home-card-text">' + c[2] + "</span></a>"; }).join("");
    var timeline = [
      ["1643", "The Long Parliament calls an assembly of divines to meet at Westminster Abbey on 1 July, to advise on the worship, government, and doctrine of the Church of England. In August the General Assembly of the Kirk of Scotland, meeting in Edinburgh, and the Scottish Convention of Estates approve the Solemn League and Covenant; on 25 September it is sworn by the English House of Commons and the Westminster Assembly at St Margaret's, Westminster. Commissioners from the Kirk of Scotland then take their seats in the Westminster Assembly."],
      ["1644", "The Covenant is ordered to be taken throughout England, and is sworn in Scotland and by Scottish and Protestant congregations in Ireland."],
      ["1645", "The Directory for the Publick Worship of God is approved by the General Assembly of the Kirk of Scotland (3 February) and by the Scottish Parliament (6 February), and the Form of Presbyterial Church Government by the same General Assembly (10 February). (This General Assembly is the Kirk's own court, not the Westminster Assembly.)"],
      ["1646–47", "The Westminster Assembly completes the Confession of Faith in December 1646 and adds the Scripture proofs in 1647. The General Assembly of the Kirk of Scotland approves the Confession on 27 August 1647, and the same General Assembly issues the Directory for Family Worship (24 August 1647)."],
      ["1647–48", "The Larger and Shorter Catechisms are completed by the Westminster Assembly in 1647, with their proofs, and approved by the General Assembly of the Kirk of Scotland in July 1648."],
    ].map(function (t) { return '<li><span class="tl-year">' + t[0] + '</span><p>' + t[1] + "</p></li>"; }).join("");
    app.innerHTML =
      '<section class="home-hero">' +
      '<div class="home-intro"><h1>The Westminster Standards</h1>' +
      '<p class="lede">The Confession of Faith, the Larger and Shorter Catechisms, the Form of Presbyterial Church Government, and the Directories for publick and family worship, together with the Sum of Saving Knowledge and the Psalms of David in Metre.</p>' +
      '<p><a class="btn" href="/harmony">Open the Harmony</a></p></div></section>' +
      '<div class="home-cards">' + cards + "</div>" +
      '<div class="home-cols"><section class="prose"><h2>What are the Westminster Standards?</h2>' +
      "<p>The Westminster Standards are the documents drawn up by the Westminster Assembly of Divines (1643–1653) and received by the Church of Scotland as part of the covenanted uniformity in religion between the churches of Scotland, England, and Ireland. They set out, from the Scriptures, the doctrine, worship, discipline, and government of the church.</p>" +
      "<p>The <a href=\"/doc/wcf\">Confession of Faith</a> gives a full and orderly statement of the reformed faith in thirty-three chapters. The <a href=\"/doc/lc\">Larger Catechism</a> was prepared chiefly for the instruction of ministers and for public teaching, and the <a href=\"/doc/sc\">Shorter Catechism</a> as a directory for catechising those of weaker capacity. The <a href=\"/doc/fpcg\">Form of Presbyterial Church Government</a> and the <a href=\"/doc/dpw\">Directory for the Publick Worship of God</a> order the government and worship of the church, and the <a href=\"/doc/dfw\">Directory for Family Worship</a> the worship of the household.</p>" +
      "<p>The Assembly gave every doctrine its proofs from Holy Scripture, which it confessed to be the only rule of faith and obedience. Those proofs appear throughout this site in the King James Version.</p>" +
      '<h2>For the Church</h2>' + PRC_NOTE + '</section>' +
      '<section class="timeline-wrap"><h2>A short history</h2><ol class="timeline">' + timeline + "</ol></section></div>";
    window.scrollTo(0, 0);
  }

  // ---------- Settings: text size, theme, offline copy ----------
  var SIZES = [["s", "Small"], ["m", "Standard"], ["l", "Large"], ["xl", "Larger"], ["xxl", "Largest"], ["xxxl", "Huge"]];
  // Music size in the app: how many screen pixels each unit of the score gets ("m" fits the tune's own lines to the width).
  var MUSIC_SIZES = [["m", "Standard"], ["l", "Large"], ["xl", "Larger"], ["xxl", "Largest"], ["xxxl", "Huge"]];
  var MUSIC_SCALE = { l: 0.74, xl: 0.85, xxl: 0.98, xxxl: 1.12 };
  var THEMES = [["light", "Light"], ["dark", "Dark"], ["auto", "Match this device"]];
  var darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function applyLook() {
    var d = document.documentElement, t = store.get("theme", "light");
    d.setAttribute("data-size", store.get("textSize", "m"));
    var dark = t === "dark" || (t === "auto" && darkQuery && darkQuery.matches);
    if (dark) d.setAttribute("data-theme", "dark"); else d.removeAttribute("data-theme");
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute("content", dark ? "#3a1414" : "#5b1f1f");
    document.querySelectorAll(".music-panel:not([hidden])").forEach(function (p) { if (p.redraw) p.redraw(); });
  }
  if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener("change", applyLook);
  window.addEventListener("storage", function (e) { if (/^wh\.(theme|textSize|musicSize)$/.test(e.key || "")) applyLook(); });
  window.__applyLook = applyLook;
  applyLook();

  // Everything the site needs to work with no connection: the texts, the music, and the organ notes the player uses.
  var SOUND = "https://paulrosen.github.io/midi-js-soundfonts/abcjs/church_organ-mp3/";
  var NOTE_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  function soundUrls() {
    var out = [];
    for (var o = 1; o <= 6; o++) NOTE_NAMES.forEach(function (n) { out.push(SOUND + n + o + ".mp3"); });
    return out.slice(4, 62); // E1 to D6: every note the psalm tunes use
  }
  var offlineJob = null;
  function saveOffline(progress) {
    if (offlineJob) return offlineJob;
    if (!window.caches) return Promise.reject(new Error("This browser cannot keep a copy for offline use."));
    var V = DATA_VERSION;
    offlineJob = fetch("/music/files.json?v=" + V).then(function (r) { return r.json(); }).then(function (f) {
      var site = ["/", "/css/site.css?v=" + V, "/js/app.js?v=" + V, "/js/music.js?v=" + V, "/manifest.webmanifest", "/img/logo.svg", "/img/abbey.svg", "/img/icon-192.png",
        "/music/tuneInfos.json?v=" + V, "/music/recommendations.json?v=" + V]
        .concat(Object.keys(DOCS).map(function (k) { return "/data/" + DOCS[k].file + ".json?v=" + V; }))
        .concat(["harmony", "psalter", "gebbie", "murray-minority-report"].map(function (d) { return "/data/" + d + ".json?v=" + V; }))
        .concat(f.psalms.map(function (p) { return "/music/psalms/" + p + ".json?v=" + V; }))
        .concat(f.tunes.map(function (t) { return "/music/tunes/" + t + ".json?v=" + V; }));
      var jobs = site.map(function (u) { return ["wh-" + V, u]; }).concat(soundUrls().map(function (u) { return ["wh-ext", u]; }));
      var done = 0, failed = 0, i = 0;
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      function worker() {
        if (i >= jobs.length) return Promise.resolve();
        var j = jobs[i++];
        return caches.open(j[0]).then(function (c) {
          return c.match(j[1]).then(function (hit) {
            if (hit) return;
            return fetch(j[1], { mode: j[0] === "wh-ext" ? "cors" : "same-origin" }).then(function (res) {
              if (res.ok) return c.put(j[1], res); failed++;
            });
          });
        }).catch(function () { failed++; }).then(function () { done++; if (progress) progress(done, jobs.length); return worker(); });
      }
      var pool = []; for (var k = 0; k < 8; k++) pool.push(worker());
      return Promise.all(pool).then(function () {
        if (failed > 3) throw new Error(failed + " files could not be saved. Check the connection and try again.");
        store.set("offline", V);
      });
    });
    offlineJob.then(function () { offlineJob = null; }, function () { offlineJob = null; });
    return offlineJob;
  }
  // When the site is updated, refresh the offline copy quietly for anyone who saved one.
  if (!IN_APP && store.get("offline", null) && store.get("offline", null) !== DATA_VERSION && navigator.onLine !== false) {
    setTimeout(function () { saveOffline().catch(function () {}); }, 6000);
  }

  function segmented(name, options, current) {
    return '<div class="seg' + (options.length > 4 ? " seg-many" : "") + '" role="radiogroup">' + options.map(function (o) {
      return '<button type="button" role="radio" aria-checked="' + (o[0] === current) + '" data-' + name + '="' + o[0] + '"' + (o[0] === current ? ' class="on"' : "") + ">" + esc(o[1]) + "</button>";
    }).join("") + "</div>";
  }
  function renderSettings() {
    setTitle("Settings");
    var saved = store.get("offline", null);
    app.innerHTML = '<div class="prose settings"><p class="eyebrow">Settings</p><h1>Settings</h1>' +
      '<p class="lede">These choices are kept on this device.</p>' +
      '<section class="set-card"><h2>Text size</h2>' + segmented("size", SIZES, store.get("textSize", "m")) +
      '<p class="set-sample">Man\'s chief end is to glorify God, and to enjoy him forever.</p>' +
      (IN_APP ? '<p class="set-note">On a psalm page this sizes the words of the psalm; the buttons stay the same.</p>' : "") + "</section>" +
      (IN_APP ? '<section class="set-card"><h2>Music size</h2>' + segmented("msize", MUSIC_SIZES, store.get("musicSize", "m")) +
        '<p class="set-note">Makes the notes and the words under them bigger. Larger sizes put the tune on more lines.</p></section>' : "") +
      '<section class="set-card"><h2>Appearance</h2>' + segmented("theme", THEMES, store.get("theme", "light")) +
      '<p class="set-note">Dark is easier on the eyes for evening worship. “Match this device” follows your phone or computer.</p></section>' +
      (IN_APP ? '<p class="set-note">Everything in this app works without a connection.</p></div>' : '<section class="set-card"><h2>Use without a connection</h2>' +
      '<p class="set-note">Save the whole site to this device: every document, all 150 psalms with their tunes, and the organ sound for playing them. It takes about 6 MB.</p>' +
      '<p class="off-status">' + (saved ? "✓ Saved on this device. It updates itself when the site changes." : "Not saved yet. Pages you have opened are kept, but not the rest.") + "</p>" +
      '<div class="off-bar" hidden><span></span></div>' +
      '<button type="button" class="btn off-save">' + (saved ? "Check the offline copy" : "Save everything to this device") + "</button></section></div>");
    app.querySelectorAll("[data-size]").forEach(function (b) {
      b.addEventListener("click", function () { store.set("textSize", b.getAttribute("data-size")); applyLook(); renderSettings(); });
    });
    app.querySelectorAll("[data-msize]").forEach(function (b) {
      b.addEventListener("click", function () { store.set("musicSize", b.getAttribute("data-msize")); applyLook(); renderSettings(); });
    });
    app.querySelectorAll("[data-theme]").forEach(function (b) {
      b.addEventListener("click", function () { store.set("theme", b.getAttribute("data-theme")); applyLook(); renderSettings(); });
    });
    var btn = app.querySelector(".off-save"), bar = app.querySelector(".off-bar"), status = app.querySelector(".off-status");
    if (btn) btn.addEventListener("click", function () {
      btn.disabled = true; bar.hidden = false; status.textContent = "Saving…";
      saveOffline(function (d, n) { bar.firstChild.style.width = Math.round(d / n * 100) + "%"; status.textContent = "Saving… " + d + " of " + n + " files"; }).then(function () {
        status.textContent = "✓ Saved on this device. It updates itself when the site changes.";
        btn.textContent = "Check the offline copy"; btn.disabled = false;
      }).catch(function (e) { status.textContent = e.message; btn.disabled = false; });
    });
    window.scrollTo(0, 0);
  }

  // ---------- Catechism memory ----------
  var MEM_STATUS = [["0", "Not started"], ["1", "Working"], ["2", "Memorized"]];
  var CATS = { sc: { name: "Shorter Catechism", doc: "sc" }, lc: { name: "Larger Catechism", doc: "lc" }, ps: { name: "Psalms" } };
  function isPs() { return mem.cat === "ps"; }
  function qLabel(n) { return isPs() ? "Psalm " + n : "Q. " + n; }
  // The psalms as memory items: the first line is the prompt, the whole psalm the answer.
  function memItems() {
    if (!isPs()) return loadDoc(CATS[mem.cat].doc).then(function (d) { return d.questions; });
    return load("psalter").then(function (ps) {
      return ps.map(function (p) {
        var vs = p.versions[0].verses;
        return { n: p.number, q: vs[0].lines[0], a: vs.map(function (v) { return v.n + " " + v.lines.join("\n"); }).join("\n\n") };
      });
    });
  }
  var mem = null, memView = { member: null, practice: null, filter: "all" };
  function memLoad() {
    mem = store.get("memory", null) || { members: [], status: {}, cat: "sc" };
    if (!CATS[mem.cat]) mem.cat = "sc";
    return mem;
  }
  function memSave() { store.set("memory", mem); }
  function memStatus(id, n) { var s = mem.status[id] && mem.status[id][mem.cat]; return (s && s[n]) || 0; }
  function memSet(id, n, v) {
    mem.status[id] = mem.status[id] || {}; mem.status[id][mem.cat] = mem.status[id][mem.cat] || {};
    if (+v) mem.status[id][mem.cat][n] = +v; else delete mem.status[id][mem.cat][n];
    memSave();
  }
  function plainAnswer(s) { return String(s || "").replace(/\{\{fn:[^}]*\}\}/g, "").replace(/<[^>]+>/g, "").replace(/\s+([,;:.?])/g, "$1").trim(); }
  function memCounts(id, qs) {
    var c = [0, 0, 0]; qs.forEach(function (q) { c[memStatus(id, q.n)]++; }); return c;
  }
  function memBar(c, total) {
    return '<div class="mem-bar" aria-hidden="true"><span class="s2" style="width:' + (c[2] / total * 100) + '%"></span><span class="s1" style="width:' + (c[1] / total * 100) + '%"></span></div>';
  }
  function renderMemory() {
    setTitle("Catechism Memory");
    memLoad();
    return memItems().then(function (qs) {
      if (memView.member && !mem.members.some(function (m) { return m.id === memView.member; })) memView.member = null;
      if (memView.practice) return memPractice(qs);
      if (memView.member) return memMember(qs);
      memFamily(qs);
    });
  }
  function memHead(sub) {
    return '<header class="mem-head"><p class="eyebrow">' + (isPs() ? "Psalm Memory" : "Catechism Memory") + "</p><h1>" + sub + "</h1>" +
      '<div class="mem-cat">' + segmented("cat", [["sc", "Shorter"], ["lc", "Larger"], ["ps", "Psalms"]], mem.cat) + "</div></header>";
  }
  function bindCat() {
    app.querySelectorAll("[data-cat]").forEach(function (b) {
      b.addEventListener("click", function () { mem.cat = b.getAttribute("data-cat"); memSave(); memView.practice = null; renderMemory(); });
    });
  }
  function memFamily(qs) {
    var cards = mem.members.map(function (m) {
      var c = memCounts(m.id, qs);
      var strip = qs.map(function (q) { return '<i class="s' + memStatus(m.id, q.n) + '"></i>'; }).join("");
      return '<div class="mem-card" data-id="' + m.id + '"><div class="mem-card-top"><h2>' + esc(m.name) + "</h2>" +
        '<button type="button" class="mem-edit" aria-label="Rename or remove ' + esc(m.name) + '">Edit</button></div>' +
        memBar(c, qs.length) +
        '<p class="mem-counts"><span class="k2">' + c[2] + ' memorized</span><span class="k1">' + c[1] + ' working</span><span class="k0">' + c[0] + " not started</span></p>" +
        '<div class="mem-strip" title="Each square is one ' + (isPs() ? "psalm" : "question") + '">' + strip + "</div>" +
        '<div class="mem-actions"><button type="button" class="btn mem-practise">Practise</button></div></div>';
    }).join("");
    app.innerHTML = '<div class="memory">' + memHead(isPs() ? "Learning the Psalms together" : "Learning the Catechism together") +
      '<p class="lede">Add each member of the family, then practise one ' + (isPs() ? "psalm" : "question") + ' at a time. Mark each as <b class="k1">working</b> or <b class="k2">memorized</b> to see where everyone is.</p>' +
      (mem.members.length ? '<div class="mem-grid">' + cards + "</div>" : '<p class="mem-empty">No one added yet. Start by adding yourself or a child below.</p>') +
      '<form class="mem-add"><label for="mem-name">Add a family member</label><div><input id="mem-name" type="text" maxlength="40" placeholder="Name" autocomplete="off"><button type="submit" class="btn">Add</button></div></form>' +
      '<details class="mem-backup"><summary>Back up or move this progress</summary><p>Progress is kept only on this device. Save a backup file to keep it safe, or to carry it to another phone or computer.</p>' +
      '<button type="button" class="mem-export">Save a backup file</button> <label class="mem-import">Restore from a backup<input type="file" accept="application/json,.json" hidden></label></details></div>';
    bindCat();
    app.querySelector(".mem-add").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = app.querySelector("#mem-name").value.trim(); if (!name) return;
      mem.members.push({ id: "m" + Date.now().toString(36), name: name }); memSave(); renderMemory();
    });
    app.querySelectorAll(".mem-card").forEach(function (card) {
      var id = card.getAttribute("data-id");
      card.querySelector(".mem-practise").addEventListener("click", function () { memView.member = id; memView.practice = { setup: true }; renderMemory().then(function () { window.scrollTo(0, 0); }); });
      card.querySelector(".mem-edit").addEventListener("click", function () {
        var m = mem.members.filter(function (x) { return x.id === id; })[0];
        var top = card.querySelector(".mem-card-top");
        top.innerHTML = '<input type="text" maxlength="40" value="' + esc(m.name) + '" aria-label="Name"><button type="button" class="mem-ok">Save</button><button type="button" class="mem-del">Remove</button>';
        top.querySelector("input").focus();
        top.querySelector(".mem-ok").addEventListener("click", function () { var v = top.querySelector("input").value.trim(); if (v) { m.name = v; memSave(); } renderMemory(); });
        top.querySelector(".mem-del").addEventListener("click", function () {
          if (!confirm("Remove " + m.name + " and all of their progress?")) return;
          mem.members = mem.members.filter(function (x) { return x.id !== id; }); delete mem.status[id]; memSave(); renderMemory();
        });
      });
    });
    app.querySelector(".mem-export").addEventListener("click", function () {
      var backup = JSON.stringify({ kind: "westminster-memory", saved: new Date().toISOString(), memory: mem }, null, 1);
      if (IN_APP && native({ type: "share", name: "catechism-memory-backup.json", text: backup })) return;
      var blob = new Blob([backup], { type: "application/json" });
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "catechism-memory-backup.json";
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    });
    app.querySelector(".mem-import input").addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      f.text().then(function (t) {
        var j = JSON.parse(t); if (!j || j.kind !== "westminster-memory" || !j.memory || !Array.isArray(j.memory.members)) throw new Error();
        if (!confirm("Replace the progress on this device with the backup from " + (j.saved || "").slice(0, 10) + "?")) return;
        mem = j.memory; memSave(); renderMemory();
      }).catch(function () { alert("That file is not a Catechism Memory backup."); });
    });
  }
  function memberName() { return esc(mem.members.filter(function (m) { return m.id === memView.member; })[0].name); }
  function memMember(qs) {
    var id = memView.member, c = memCounts(id, qs), f = memView.filter;
    var rows = qs.filter(function (q) { return f === "all" || String(memStatus(id, q.n)) === f; }).map(function (q) {
      var s = memStatus(id, q.n);
      return '<li class="mem-q s' + s + '"><details><summary><span class="mem-n">' + qLabel(q.n) + "</span> " + esc(plainAnswer(q.q)) + "</summary><p>" + esc(isPs() ? q.a : plainAnswer(q.a)) + "</p></details>" +
        segmented("st-" + q.n, MEM_STATUS, String(s)) + "</li>";
    }).join("");
    app.innerHTML = '<div class="memory"><button type="button" class="m-back mem-back">← The whole family</button>' + memHead(memberName()) +
      memBar(c, qs.length) +
      '<p class="mem-counts"><span class="k2">' + c[2] + ' memorized</span><span class="k1">' + c[1] + ' working</span><span class="k0">' + c[0] + " not started</span></p>" +
      '<p><button type="button" class="btn mem-practise">Practise</button></p>' +
      '<div class="mem-filter">' + segmented("filter", [["all", "All"], ["0", "Not started"], ["1", "Working"], ["2", "Memorized"]], f) + "</div>" +
      '<ol class="mem-list">' + (rows || '<li class="mem-none">Nothing here yet.</li>') + "</ol></div>";
    bindCat();
    app.querySelector(".mem-back").addEventListener("click", function () { memView.member = null; renderMemory().then(function () { window.scrollTo(0, 0); }); });
    app.querySelector(".mem-practise").addEventListener("click", function () { memView.practice = { setup: true }; renderMemory().then(function () { window.scrollTo(0, 0); }); });
    app.querySelectorAll("[data-filter]").forEach(function (b) { b.addEventListener("click", function () { memView.filter = b.getAttribute("data-filter"); var y = window.scrollY; renderMemory().then(function () { window.scrollTo(0, y); }); }); });
    qs.forEach(function (q) {
      app.querySelectorAll("[data-st-" + q.n + "]").forEach(function (b) {
        b.addEventListener("click", function () { memSet(id, q.n, b.getAttribute("data-st-" + q.n)); var y = window.scrollY; renderMemory().then(function () { window.scrollTo(0, y); }); });
      });
    });
  }
  function memPractice(qs) {
    var id = memView.member, p = memView.practice;
    if (p.setup) {
      // Where to start: every question (or psalm) as a square, coloured by how far along it is.
      var noun = isPs() ? "psalm" : "question";
      app.innerHTML = '<div class="memory"><button type="button" class="m-back mem-back">← The whole family</button>' +
        '<p class="eyebrow mem-pick-who">' + memberName() + "</p>" +
        '<h1 class="mem-pick-h">Where would you like to start?</h1>' +
        '<p class="mem-legend"><span><i class="s2"></i>Memorized</span><span><i class="s1"></i>Working on it</span><span><i class="s0"></i>Not started</span></p>' +
        '<div class="mem-pick">' + qs.map(function (q) { return '<button type="button" class="s' + memStatus(id, q.n) + '" data-start="' + q.n + '" aria-label="' + (isPs() ? "Psalm " : "Question ") + q.n + '">' + q.n + "</button>"; }).join("") + "</div>" +
        '<p class="mem-pick-note">Practice goes on from the ' + noun + " you choose, one at a time.</p></div>";
      app.querySelector(".mem-back").addEventListener("click", function () { memView.practice = null; memView.member = null; renderMemory().then(function () { window.scrollTo(0, 0); }); });
      app.querySelectorAll("[data-start]").forEach(function (b) {
        b.addEventListener("click", function () {
          var start = +b.getAttribute("data-start");
          var list = qs.filter(function (q) { return q.n >= start; }).map(function (q) { return q.n; });
          memView.practice = { list: list, i: 0, shown: false, marks: [0, 0, 0] };
          renderMemory().then(function () { window.scrollTo(0, 0); });
        });
      });
      return;
    }
    if (p.i >= p.list.length) {
      app.innerHTML = '<div class="memory">' + memHead("Well done, " + memberName()) +
        '<div class="mem-done"><p>' + p.list.length + " " + (isPs() ? "psalm" : "question") + (p.list.length === 1 ? "" : "s") + " practised.</p>" +
        '<p class="mem-counts"><span class="k2">' + p.marks[2] + ' memorized</span><span class="k1">' + p.marks[1] + " still working</span></p>" +
        '<p><button type="button" class="btn mem-again">Practise more</button> <button type="button" class="mem-back2">The whole family</button></p></div></div>';
      bindCat();
      app.querySelector(".mem-again").addEventListener("click", function () { memView.practice = { setup: true }; renderMemory(); });
      app.querySelector(".mem-back2").addEventListener("click", function () { memView.practice = null; memView.member = null; renderMemory(); });
      return;
    }
    var q = qs.filter(function (x) { return x.n === p.list[p.i]; })[0], s = memStatus(id, q.n);
    app.innerHTML = '<div class="memory"><button type="button" class="m-back mem-back">← Choose where to start</button>' +
      '<div class="mem-flash s' + s + '"><p class="mem-qn">' + (isPs() ? "Psalm " : "Question ") + q.n + "</p><p class=\"mem-qq\">" + esc(plainAnswer(q.q)) + (isPs() ? " …" : "") + "</p>" +
      (p.shown ? '<p class="mem-qa' + (isPs() ? " mem-psalm" : "") + '">' + esc(isPs() ? q.a : plainAnswer(q.a)) + "</p>" +
        '<div class="mem-marks"><button type="button" data-mark="2" class="k2">Memorized</button><button type="button" data-mark="1" class="k1">Still working</button></div>'
        : '<button type="button" class="btn mem-show">' + (isPs() ? "Show the psalm" : "Show the answer") + "</button>") +
      "</div>" +
      '<div class="mem-nav"><button type="button" class="mem-prev"' + (p.i ? "" : " disabled") + '>‹ Previous</button><button type="button" class="mem-skip">Next ›</button></div></div>';
    app.querySelector(".mem-back").addEventListener("click", function () { memView.practice = { setup: true }; renderMemory(); });
    var show = app.querySelector(".mem-show");
    if (show) { show.addEventListener("click", function () { p.shown = true; renderMemory(); }); show.focus(); }
    app.querySelectorAll("[data-mark]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = +b.getAttribute("data-mark");
        memSet(id, q.n, v); p.marks[v]++; p.i++; p.shown = false; renderMemory();
      });
    });
    app.querySelector(".mem-prev").addEventListener("click", function () { p.i = Math.max(0, p.i - 1); p.shown = false; renderMemory(); });
    app.querySelector(".mem-skip").addEventListener("click", function () { p.i++; p.shown = false; renderMemory(); });
  }

  // ---------- Standards (the app's third tab) ----------
  function renderStandards() {
    setTitle("Confessional Standards");
    var row = function (href, title, text) { return '<a class="std-row" href="' + href + '"><span><b>' + title + "</b><small>" + text + "</small></span></a>"; };
    app.innerHTML = '<div class="standards"><p class="eyebrow">Confessional Standards</p><h1>The Westminster Standards</h1>' +
      '<form class="std-search" role="search"><input type="search" placeholder="Search the Standards and Psalms" aria-label="Search the Standards and Psalms" enterkeyhint="search"></form>' +
      '<a class="std-harmony" href="/harmony/"><b>The Harmony</b><span>All of the Standards side by side under each head of doctrine, with the proofs and psalms.</span></a>' +
      '<h2>The Standards</h2><div class="std-list">' +
      row("/confession/", "The Confession of Faith", "Thirty-three chapters, with the proofs") +
      row("/larger-catechism/", "The Larger Catechism", "196 questions") +
      row("/shorter-catechism/", "The Shorter Catechism", "107 questions") +
      row("/doc/fpcg/", "The Form of Presbyterial Church Government", "The government of the church") +
      row("/doc/dpw/", "The Directory for the Publick Worship of God", "The order of public worship") +
      row("/doc/dfw/", "The Directory for Family Worship", "Worship in the household") +
      row("/doc/ssk/", "The Sum of Saving Knowledge", "The doctrine of salvation, and its use") +
      (IN_APP ? "" : '</div><h2>Further reading</h2><div class="std-list">' +
      row("/essay/gebbie/", "Experimental Religion", "Douglas Gebbie") +
      row("/essay/murray/", "Psalmody", "The Minority Report of John Murray and William Young")) +
      '</div><h2>This app</h2><div class="std-list">' +
      row("/about/", "About", "Sources, credits and permissions") +
      row("/privacy/", "Privacy", "Nothing personal is collected") +
      "</div></div>";
    app.querySelector(".std-search").addEventListener("submit", function (e) {
      e.preventDefault(); var q = this.querySelector("input").value.trim(); if (q) navigate("/search/" + encodeURIComponent(q));
    });
    window.scrollTo(0, 0);
  }

  // ---------- Privacy ----------
  function renderPrivacy() {
    setTitle("Privacy");
    app.innerHTML = '<div class="prose"><p class="eyebrow">Privacy</p><h1>Privacy</h1>' + PRIVACY_HTML + "</div>";
    window.scrollTo(0, 0);
  }
  var PRIVACY_HTML =
    "<p><em>Last updated 17 December 2026.</em></p>" +
    "<p>This site and app do not ask for your name, email, or any account. They show no advertising and do not track you.</p>" +
    "<h2>What stays on your device</h2>" +
    "<p>Your settings (text size, light or dark, how proofs are shown), the names and progress you enter in Catechism Memory, and any copy you save for offline use are stored only on your own phone or computer. They are never sent to us or anyone else. You can remove them at any time by clearing this site’s data in your browser, or by deleting the app.</p>" +
    "<h2>Services the site uses</h2>" +
    "<p>Like any website, these services receive the ordinary technical details of a request, such as your IP address and browser type, when they deliver their part of the page:</p><ul>" +
    "<li><b>GitHub Pages</b> hosts the site, and <b>Cloudflare</b> provides its web address.</li>" +
    "<li><b>Google Fonts</b> supplies the typefaces.</li>" +
    "<li><b>Logos Reftagger</b> shows the King James text when you hover over or tap a Scripture reference.</li>" +
    "<li>The organ sound for playing the psalm tunes comes from a public collection hosted on GitHub.</li></ul>" +
    "<p>We do not receive personal information from these services, and we do not use analytics or advertising cookies.</p>" +
    "<h2>Children</h2><p>Catechism Memory may hold a child’s first name, entered by a parent. It stays on the family’s own device and is never collected.</p>" +
    "<h2>Questions</h2><p>This site serves the Presbyterian Reformed Church. Questions about this policy can be sent through <a href=\"https://presbyterianreformed.org\" rel=\"noopener\">presbyterianreformed.org</a>.</p>";

  // ---------- About ----------
  function renderAbout() {
    setTitle("About");
    app.innerHTML = '<div class="prose"><p class="eyebrow">About</p><h1>About this Harmony</h1>' +
      "<p>This site sets the documents of the Westminster Assembly side by side under each head of doctrine. Use the toggle on the Harmony page to read the Confession of Faith alone, the Confession with the Larger and Shorter Catechisms, or all of the Standards together, which adds the Form of Presbyterial Church Government, the Directory for the Publick Worship of God, the Directory for Family Worship, and the Sum of Saving Knowledge.</p>" +
      "<p>The footnote numbers in the Confession and Catechisms open their Scripture proofs. Every reference is linked through Logos Reftagger to the King James Version: hover a reference to read the passage.</p>" +
      "<p>Each head of doctrine also points to psalms from the Scottish metrical Psalter of 1650 that sing the same truth. The whole Psalter can be read on its own under <a href=\"/psalter\">Psalter</a>. Each psalm can be shown set to music, with its words under the notes, using the <a href=\"https://alpha.psalterapp.com/\" rel=\"noopener\">Integrated Psalter App</a> by Jonathan Levi, used with permission.</p>" +
      (IN_APP ? "" : "<h2>Further reading</h2><p><a href=\"/essay/gebbie\">Experimental Religion</a> reproduces an essay by Douglas Gebbie, and <a href=\"/essay/murray\">Psalmody</a> reproduces the Minority Report of John Murray and William Young to the Fourteenth General Assembly of the Orthodox Presbyterian Church (1947). Both appear with permission.</p>") +
      "<h2>For the Church</h2>" + PRC_NOTE + "</div>";
  }
  function renderNotFound() { app.innerHTML = '<div class="prose"><h1>Not found</h1><p><a href="/">Return home</a></p></div>'; }

  // ---------- Router ----------
  function route() { return (location.pathname.replace(/^\/+|\/+$/g, "") || "home").split("/"); }
  // Old #/ links (shared before the site had real addresses) move to the matching path.
  (function () {
    var h = location.hash;
    if (h.indexOf("#/") !== 0) return;
    var path = h.slice(1).replace(/^\/wcf(\/|$)/, "/confession$1");
    history.replaceState(null, "", path === "/" ? "/" : path.replace(/\/?$/, "/"));
  })();
  function navigate(href) {
    var u = new URL(href, location.href);
    if (!/\/$/.test(u.pathname)) u.pathname += "/";
    if (u.pathname + u.search === location.pathname + location.search) { go(); return; }
    history.pushState(null, "", u.pathname + u.search);
    go();
  }
  var lastView = null;
  function go() {
    exitFull();
    stopMusic();
    var p = route();
    var view = p[0];
    document.querySelectorAll(".primary-nav [data-nav]").forEach(function (a) {
      var on = a.getAttribute("data-nav") === view || (view === "essay" && a.getAttribute("data-nav") === p[1]);
      a.classList.toggle("active", on);
    });
    document.querySelectorAll(".nav-group-btn").forEach(function (b) { b.classList.toggle("active", view === "doc"); });
    closeMenus();
    var key = view + "/" + (p[1] || "");
    var same = key === lastView;
    lastView = key;
    // In the app the psalm pages and settings keep their controls one size; only the words grow (see site.css).
    document.documentElement.classList.toggle("fixed-size", IN_APP && (view === "psalter" || view === "settings"));
    document.documentElement.setAttribute("data-view", view || "home");
    if (IN_APP) { showTabs(true); lastScrollY = 0; }
    if (view === "harmony") {
      if (same && app.querySelector(".harmony")) { if (p[1]) scrollToId(p[1]); return; }
      return renderHarmony(p[1]).catch(fail);
    }
    if (view === "doc") {
      if (same && app.querySelector(".doc-body")) { if (p[2]) scrollToId(p[2]); return; }
      return renderDoc(p[1], p[2]).catch(fail);
    }
    if (STANDALONE[view]) {
      if (same && app.querySelector(".doc-body")) { if (p[1]) scrollToId(p[1]); return; }
      return renderDoc(STANDALONE[view], p[1], true).catch(fail);
    }
    if (view === "psalter") return renderPsalter(p[1]).catch(fail);
    if (view === "essay") {
      if (same && app.querySelector(".doc-body")) { if (p[2]) scrollToId(p[2]); return; }
      return renderEssay(p[1]).then(function () { if (p[2]) scrollToId(p[2]); else window.scrollTo(0, 0); }).catch(fail);
    }
    if (view === "search") return renderSearch(decodeURIComponent(p.slice(1).join("/"))).catch(fail);
    if (view === "about") return renderAbout();
    if (view === "settings") return renderSettings();
    if (view === "standards") return renderStandards();
    if (view === "privacy") return renderPrivacy();
    if (view === "memory") { memView = { member: null, practice: null, filter: "all" }; return renderMemory().then(function () { window.scrollTo(0, 0); }).catch(fail); }
    if (view === "home") return renderHome();
    renderNotFound();
  }
  function fail(err) {
    console.error(err);
    app.innerHTML = '<div class="prose"><h1>Something went wrong</h1><p>' + esc(err.message) + "</p></div>";
  }
  window.addEventListener("popstate", go);
  // Internal links change the page without a full reload.
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest("a[href]"); if (!a || a.target || a.hasAttribute("download")) return;
    var href = a.getAttribute("href");
    if (href.charAt(0) !== "/" || href.charAt(1) === "/" || /^\/(data|img|css|js)\//.test(href)) return;
    e.preventDefault(); closeMenus(); navigate(href);
  });

  // ---------- Menus ----------
  function closeMenus() {
    document.querySelectorAll(".nav-group.open").forEach(function (g) { g.classList.remove("open"); g.querySelector("button").setAttribute("aria-expanded", "false"); });
    var nav = document.getElementById("primary-nav"); nav.classList.remove("open");
    document.querySelector(".menu-btn").setAttribute("aria-expanded", "false");
  }
  document.querySelectorAll(".nav-group-btn").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var g = b.parentNode, open = !g.classList.contains("open");
      g.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open));
    });
  });
  document.querySelector(".menu-btn").addEventListener("click", function (e) {
    e.stopPropagation();
    var nav = document.getElementById("primary-nav"); var open = !nav.classList.contains("open");
    nav.classList.toggle("open", open); this.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".primary-nav") && !e.target.closest(".menu-btn")) closeMenus(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenus(); });

  go();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("/sw.js").catch(function () {});
})();
