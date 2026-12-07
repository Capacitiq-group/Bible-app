/* Bible Study — app logic (no dependencies, works fully offline) */
(function () {
  "use strict";

  const { books, overview } = window.BS_DATA;
  const GENRES = [
    ["law", "The Law"], ["history", "History"], ["wisdom", "Wisdom & Poetry"],
    ["major", "Major Prophets"], ["minor", "Minor Prophets"], ["gospels", "Gospels & Acts"],
    ["paul", "Paul's Letters"], ["general", "General Letters"], ["prophecy", "Prophecy"]
  ];
  const LS = {
    fav: "bs.favorites", prog: "bs.progress", notes: "bs.notes", set: "bs.settings"
  };
  const store = {
    get(key, fallback) {
      try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
      catch (e) { return fallback; }
    },
    set(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
  };
  let settings = Object.assign({ fs: "m", tr: "both" }, store.get(LS.set, {}));
  const favorites = Object.assign({ books: [], verses: [] }, store.get(LS.fav, {}));
  let progress = store.get(LS.prog, {});
  let notes = store.get(LS.notes, {});

  const saveSettings = () => store.set(LS.set, settings);
  const saveFavs = () => store.set(LS.fav, favorites);
  const saveProgress = () => store.set(LS.prog, progress);
  const saveNotes = () => store.set(LS.notes, notes);

  /* ---------- helpers ---------- */
  const view = document.getElementById("view");
  const esc = (s) => String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  const escAttr = esc;
  const byId = new Map(books.map(b => [b.id, b]));
  const bookIdx = new Map(books.map((b, i) => [b.id, i]));
  const bgLink = (ref, tr) =>
    `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref)}&version=${tr}`;
  const isFavBook = (id) => favorites.books.includes(id);
  const isFavVerse = (ref) => favorites.verses.includes(ref);
  const isRead = (id) => !!progress[id];
  const dayOfYear = () => {
    const d = new Date();
    return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  };
  const verseOfDay = () => books[dayOfYear() % books.length];
  const smartQuote = (text) => {
    const t = String(text).trim();
    if (t.startsWith("“") || t.startsWith("\"") || t.endsWith("”") || t.endsWith("\"")) return t;
    return `“${t}”`;
  };

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast"; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }

  function verseHTML(v, opts) {
    opts = opts || {};
    const tr = settings.tr;
    const star = isFavVerse(v.ref) ? "on" : "";
    let body = "";
    const part = (label, text, quot) =>
      `<p class="verse-body${quot ? " quot" : ""}">${esc(text)}</p>` +
      `<div class="verse-tr">${label}</div>`;
    if (tr === "NLT") body = part("NLT", v.nlt, true);
    else if (tr === "NIrV") body = part("NIrV", v.nirv, true);
    else body = part("NLT", v.nlt, true) + part("NIrV", v.nirv, true);
    const starBtn = opts.noStar ? "" :
      `<button class="verse-star ${star}" data-star-verse="${escAttr(v.ref)}" aria-label="Star verse" title="Add to favorites">★</button>`;
    return `<div class="verse-card">
      <div class="verse-ref"><a href="${bgLink(v.ref, tr === "both" ? "NLT" : tr)}" target="_blank" rel="noopener">${esc(v.ref)}</a></div>
      ${body}
      <div class="verse-actions">${starBtn}
        <a class="readlink" target="_blank" rel="noopener" href="${bgLink(v.ref, tr === "both" ? "NLT" : tr)}">Read full chapter ↗</a>
      </div>
    </div>`;
  }

  function transToggleHTML() {
    const btn = (id, label) =>
      `<button data-tr="${id}" class="${settings.tr === id ? "active" : ""}">${label}</button>`;
    return `<div class="trans-toggle"><span class="setting-label">Translation</span>
      <div class="seg" role="group" aria-label="Translation">${btn("NLT", "NLT")}${btn("NIrV", "NIrV")}${btn("both", "Both")}</div>
    </div>`;
  }

  /* ---------- views ---------- */
  function homeHTML() {
    const vod = verseOfDay();
    const readCount = books.filter(b => isRead(b.id)).length;
    const pct = Math.round(readCount / books.length * 100);
    const vodText = settings.tr === "NIrV" ? vod.memory.nirv : vod.memory.nlt;
    const vodTr = settings.tr === "NIrV" ? "NIrV" : "NLT";
    const tabs = GENRES.map(([g, label]) => {
      const cnt = books.filter(b => b.genre === g).length;
      return `<button class="tab ${state.tab === g ? "active" : ""}" data-tab="${g}">${label}<span class="cnt">${cnt}</span></button>`;
    }).join("");
    let grid;
    if (state.tab === "all") {
      grid = GENRES.map(([g, label]) => {
        const list = books.filter(b => b.genre === g);
        return `<section class="genre-block"><div class="genre-title"><h2>${label}</h2><span>${list.length} books</span></div>
          <div class="book-grid">${list.map(bookCard).join("")}</div></section>`;
      }).join("");
    } else {
      const list = books.filter(b => b.genre === state.tab);
      grid = `<section class="genre-block"><div class="genre-title"><h2>${GENRES.find(x => x[0] === state.tab)[1]}</h2><span>${list.length} books</span></div>
        <div class="book-grid">${list.map(bookCard).join("")}</div></section>`;
    }
    return `
      <div class="hero">
        <h1>All 66 Books. One Grand Story.</h1>
        <p>Author, dates, background, themes, people, places, events, lessons about God and Jesus, memory verses and key scriptures — for every book of the Bible, in the NLT and NIrV. Works fully offline.</p>
        <div class="verseofday">
          <div class="vod-label">Verse of the day</div>
          <blockquote>${smartQuote(esc(vodText))}</blockquote>
          <div><span class="vod-ref">${esc(vod.memory.ref)}</span> <span class="vod-tr">(${vodTr})</span> · <a href="#/book/${vod.id}">${esc(vod.name)}</a></div>
        </div>
        <div class="searchbar">
          <span class="search-ic" aria-hidden="true">⌕</span>
          <input id="searchInput" type="search" placeholder="Search books, people, places, themes, verses…" autocomplete="off">
        </div>
        <div class="progress-strip"><span>${readCount} of 66 books studied (${pct}%)</span>
          <div class="bar"><div class="fill" style="width:${pct}%"></div></div>
        </div>
        <div class="tabs" role="tablist">${tabs}<button class="tab ${state.tab === "all" ? "active" : ""}" data-tab="all">All 66</button></div>
      </div>
      ${grid}`;
  }

  function bookCard(b) {
    const badges =
      (isFavBook(b.id) ? `<span class="badge fav" title="Favorite">★</span>` : "") +
      (isRead(b.id) ? `<span class="badge done" title="Marked as studied">✓</span>` : "");
    return `<a class="book-card" href="#/book/${b.id}">
      ${badges ? `<span class="bc-badges">${badges}</span>` : ""}
      <div class="bc-top">
        <span class="bc-abbr ${b.testament === "OT" ? "ot" : "nt"}">${esc(b.abbr)}</span>
        <h3>${esc(b.name)}</h3>
        <span class="bc-ch">${b.chapters} ch</span>
      </div>
      <p class="bc-sum">${esc(b.summary)}</p>
      <div class="bc-meta">${esc(b.authorQuick)} · ${esc(b.dateQuick)}</div>
    </a>`;
  }

  function bookHTML(b) {
    const idx = bookIdx.get(b.id);
    const prev = books[(idx + books.length - 1) % books.length];
    const next = books[(idx + 1) % books.length];
    const gLabel = (GENRES.find(g => g[0] === b.genre) || [])[1] || b.genre;
    const fav = isFavBook(b.id);
    const read = isRead(b.id);
    const note = notes[b.id] || "";
    const themes = b.themes.map(t => `<li><span class="item-title">${esc(t.title)}</span>${esc(t.text)}</li>`).join("");
    const people = b.people.map(p => `<li><span class="item-title">${esc(p.name)}</span>${esc(p.text)}</li>`).join("");
    const places = b.places.map(p => `<li><span class="item-title">${esc(p.name)}</span>${esc(p.text)}</li>`).join("");
    const events = b.events.map(e => `<li><span class="item-title">${esc(e.title)}</span>${esc(e.text)}</li>`).join("");
    const keys = b.keyVerses.map(v => verseHTML(v)).join("");
    const memTr = settings.tr === "NIrV" ? b.memory.nirv : b.memory.nlt;
    const memTrLabel = settings.tr === "NIrV" ? "NIrV" : "NLT";
    return `
      <div class="breadcrumb"><a href="#/home">Home</a> › ${esc(gLabel)} › ${esc(b.name)}</div>
      <div class="bookhead">
        <div class="bookhead-top">
          <div>
            <h1>${esc(b.name)}</h1>
            <div class="bh-genre">${esc(gLabel)} · ${b.chapters} chapters · ${b.testament === "OT" ? "Old Testament" : "New Testament"}</div>
          </div>
          <div class="bh-actions">
            <button class="icon-btn ${fav ? "fav" : ""}" data-fav-book="${b.id}" title="Favorite book">${fav ? "★ Starred" : "☆ Star"}</button>
            <button class="icon-btn" data-read-book="${b.id}" title="Mark as studied">${read ? "✓ Studied" : "Mark studied"}</button>
          </div>
        </div>
        <p class="bh-summary">${esc(b.summary)}</p>
        <div class="chips">
          <span class="chip">Author: <b>${esc(b.authorQuick)}</b></span>
          <span class="chip">Date: <b>${esc(b.dateQuick)}</b></span>
          <span class="chip">${b.testament}</span>
        </div>
        ${transToggleHTML()}
      </div>

      <div class="sections">
        <section class="section"><h2><span class="sec-ic">✒</span>Author</h2><p>${esc(b.author)}</p></section>
        <section class="section"><h2><span class="sec-ic">◷</span>When &amp; Where It Was Written</h2><p>${esc(b.written)}</p></section>
        <section class="section"><h2><span class="sec-ic">⌂</span>Historical Background</h2><p>${esc(b.background)}</p></section>
        <section class="section"><h2><span class="sec-ic">❖</span>Major Themes</h2><ul class="theme-list">${themes}</ul></section>
        <section class="section"><h2><span class="sec-ic">☺</span>Key People</h2><ul class="people-list">${people}</ul></section>
        <section class="section"><h2><span class="sec-ic">◎</span>Key Places</h2><ul class="place-list">${places}</ul></section>
        <section class="section"><h2><span class="sec-ic">⚡</span>Major Events</h2><ul class="event-list">${events}</ul></section>
        <section class="section"><h2><span class="sec-ic">✦</span>Lessons About God</h2><p>${esc(b.lessons.god)}</p></section>
        <section class="section"><h2><span class="sec-ic">✝</span>Lessons About Jesus</h2><p>${esc(b.lessons.jesus)}</p></section>
        <section class="section memory-hero">
          <div class="mem-label">Memory Verse</div>
          <blockquote>${smartQuote(esc(memTr))}</blockquote>
          <div class="verse-ref" style="margin-top:.4rem">${esc(b.memory.ref)} <span class="verse-tr" style="display:inline">(${memTrLabel})</span></div>
          <div class="verse-actions">
            <button class="verse-star ${isFavVerse(b.memory.ref) ? "on" : ""}" data-star-verse="${escAttr(b.memory.ref)}" title="Star verse">★</button>
            <a class="readlink" target="_blank" rel="noopener" href="${bgLink(b.memory.ref, memTrLabel)}">Read on BibleGateway ↗</a>
          </div>
        </section>
        <section class="section"><h2><span class="sec-ic">❝</span>Important Scriptures</h2>${keys}</section>
        <section class="section">
          <h2><span class="sec-ic">✎</span>My Notes</h2>
          <textarea class="notes-area" id="noteArea" placeholder="What is God teaching you in ${esc(b.name)}? Notes save automatically on this device." aria-label="Notes for ${esc(b.name)}">${esc(note)}</textarea>
          <div class="notes-saved" id="noteSaved"></div>
        </section>
      </div>

      <div class="booknav">
        <a class="btn" href="#/book/${prev.id}">‹ ${esc(prev.name)}</a>
        <a class="btn primary" href="#/overview">Bible Overview</a>
        <a class="btn" href="#/book/${next.id}">${esc(next.name)} ›</a>
      </div>`;
  }

  function overviewHTML() {
    const bs = overview.bigStory;
    const acts = bs.acts.map(a => `<li><span class="act-title">${esc(a.title)}</span><p class="muted" style="margin:.35rem 0 0">${esc(a.text)}</p></li>`).join("");
    const groupHTML = (g) => g.groups.map(x =>
      `<li><span class="item-title">${esc(x.name)}</span>${esc(x.detail)}</li>`).join("");
    const rows = overview.timeline.rows.map(r =>
      `<tr><td class="tl-era">${esc(r.era)}</td><td class="tl-date">${esc(r.date)}</td><td>${esc(r.where)}</td><td>${esc(r.books)}</td><td>${esc(r.note)}</td></tr>`).join("");
    const paths = overview.readingPaths.paths.map(p =>
      `<li><span class="item-title">${esc(p.name)}</span>${esc(p.detail)}</li>`).join("");
    const how = overview.howToUse.items.map(i => `<li>${esc(i)}</li>`).join("");
    return `<div class="overview">
      <div class="pagehead">
        <h1>The Bible Overview</h1>
        <p class="lead">${esc(overview.intro)}</p>
      </div>
      <section class="section"><h2>${esc(bs.title)}</h2><p class="muted">${esc(bs.lead)}</p>
        <ul class="act-list">${acts}</ul></section>
      <section class="section"><h2>${esc(overview.structure.ot.title)}</h2><p class="muted">${esc(overview.structure.ot.lead)}</p>
        <ul class="theme-list">${groupHTML(overview.structure.ot)}</ul></section>
      <section class="section"><h2>${esc(overview.structure.nt.title)}</h2><p class="muted">${esc(overview.structure.nt.lead)}</p>
        <ul class="theme-list">${groupHTML(overview.structure.nt)}</ul></section>
      <section class="section"><h2>${esc(overview.timeline.title)}</h2><p class="muted">${esc(overview.timeline.lead)}</p>
        <div class="tbl-wrap"><table class="timeline">
          <thead><tr><th>Era</th><th>Approx. dates</th><th>Where</th><th>Books</th><th>What happens</th></tr></thead>
          <tbody>${rows}</tbody></table></div></section>
      <section class="section"><h2>${esc(overview.readingPaths.title)}</h2><p class="muted">${esc(overview.readingPaths.lead)}</p>
        <ul class="path-list">${paths}</ul></section>
      <section class="section"><h2>${esc(overview.howToUse.title)}</h2><ul class="use-list">${how}</ul></section>
      <section class="section"><h2>${esc(overview.translations.title)}</h2>
        <p class="muted" style="margin-top:.5rem"><b>NLT:</b> ${esc(overview.translations.nlt)}</p>
        <p class="muted"><b>NIrV:</b> ${esc(overview.translations.nirv)}</p></section>
    </div>`;
  }

  function favoritesHTML() {
    const favBooks = favorites.books.map(id => byId.get(id)).filter(Boolean);
    const favVerses = favorites.verses
      .map(ref => {
        for (const b of books) {
          if (b.memory.ref === ref) return { v: b.memory, b };
          const k = b.keyVerses.find(v => v.ref === ref);
          if (k) return { v: k, b };
        }
        return null;
      })
      .filter(Boolean);
    const bookCards = favBooks.map(bookCard).join("");
    const verseCards = favVerses.map(({ v, b }) => {
      const html = verseHTML({ ref: v.ref, nlt: v.nlt, nirv: v.nirv });
      return html.replace(`</div>\n    </div>`, `</div><div class="verse-tr">in <a href="#/book/${b.id}" style="color:inherit">${esc(b.name)}</a></div></div>`);
    }).join("");
    const emptyB = favBooks.length ? "" : `<div class="empty-state"><div class="es-ic">☆</div>No favorite books yet — tap “☆ Star” on any book page.</div>`;
    const emptyV = favVerses.length ? "" : `<div class="empty-state"><div class="es-ic">★</div>No favorite verses yet — tap the ★ on any verse.</div>`;
    return `<div class="pagehead"><h1>Favorites</h1><p>Books and verses you starred, saved on this device.</p></div>
      <section class="section"><h2>Starred Books</h2>${emptyB}
        ${favBooks.length ? `<div class="book-grid">${bookCards}</div>` : ""}</section>
      <section class="section"><h2>Starred Verses</h2>${emptyV}${verseCards}</section>`;
  }

  function progressHTML() {
    const done = books.filter(b => isRead(b.id)).length;
    const pct = Math.round(done / books.length * 100);
    const byGenre = GENRES.map(([g, label]) => {
      const list = books.filter(b => b.genre === g);
      const d = list.filter(b => isRead(b.id)).length;
      const p = Math.round(d / list.length * 100);
      return `<div class="bar-row"><div class="br-top"><span>${label}</span><span>${d}/${list.length}</span></div>
        <div class="br-bar"><div class="br-fill" style="width:${p}%"></div></div></div>`;
    }).join("");
    const list = books.map(b => `<li>
      <input type="checkbox" data-progress-book="${b.id}" ${isRead(b.id) ? "checked" : ""} aria-label="Mark ${esc(b.name)} studied">
      <span class="pl-name"><a href="#/book/${b.id}">${esc(b.name)}</a></span>
      <span class="pl-chip">${b.testament} · ${esc(b.authorQuick)}</span>
    </li>`).join("");
    return `<div class="pagehead"><h1>My Progress</h1>
      <p>Mark books as you study them. ${done} of 66 done — stored only on this device.</p></div>
      <div class="ring-row">
        <div class="ring" style="--p:${pct}"><div class="inner">${pct}%</div></div>
        <div class="ring-stats">
          <span><b>${done}</b> books studied</span>
          <span><b>${books.length - done}</b> to go</span>
          <span>${Object.keys(notes).filter(k => (notes[k] || "").trim()).length} books with notes</span>
          <button class="btn danger" id="resetProgressBtn" style="margin-top:.3rem">Reset progress</button>
        </div>
      </div>
      <section class="section"><h2>By Section</h2>${byGenre}</section>
      <section class="section"><h2>Checklist</h2><ul class="progress-list">${list}</ul></section>`;
  }

  function highlight(text, q) {
    const safe = esc(text);
    const i = safe.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return safe;
    return safe.slice(0, i) + "<mark>" + safe.slice(i, i + q.length) + "</mark>" + safe.slice(i + q.length);
  }

  function searchHTML(q) {
    const query = q.trim();
    if (query.length < 2) return `<div class="pagehead"><h1>Search</h1><p>Type at least two characters.</p></div>`;
    const ql = query.toLowerCase();
    const has = (s) => s && s.toLowerCase().includes(ql);

    const bookHits = [], verseHits = [], noteHits = [];
    for (const b of books) {
      const inMeta = has(b.name) || has(b.abbr) || has(b.summary) || has(b.author) || has(b.authorQuick) ||
        has(b.dateQuick) || has(b.written) || has(b.background) ||
        b.themes.some(t => has(t.title) || has(t.text)) ||
        b.people.some(p => has(p.name) || has(p.text)) ||
        b.places.some(p => has(p.name) || has(p.text)) ||
        b.events.some(e => has(e.title) || has(e.text)) ||
        has(b.lessons.god) || has(b.lessons.jesus);
      if (inMeta) bookHits.push(b);
      for (const v of [b.memory, ...b.keyVerses]) {
        if (has(v.nlt) || has(v.nirv) || has(v.ref)) verseHits.push({ v, b });
      }
      const n = notes[b.id];
      if (n && has(n)) noteHits.push({ b, n });
    }

    const fmt = (t) => { const i = t.toLowerCase().indexOf(ql); return i < 0 ? esc(t) : esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + query.length)) + "</mark>" + esc(t.slice(i + query.length)); };
    const gB = bookHits.length ? `<div class="result-group"><h2>Books (${bookHits.length})</h2>` +
      bookHits.slice(0, 30).map(b => `<a class="result-item" href="#/book/${b.id}">
        <div class="ri-title">${fmt(b.name)} <span class="ri-sub">${b.testament} · ${esc(b.authorQuick)} · ${esc(b.dateQuick)}</span></div>
        <div class="ri-text">${fmt(b.summary)}</div></a>`).join("") + `</div>` : "";
    const gV = verseHits.length ? `<div class="result-group"><h2>Verses (${verseHits.length})</h2>` +
      verseHits.slice(0, 40).map(({ v, b }) => `<a class="result-item" href="#/book/${b.id}">
        <div class="ri-title">${fmt(v.ref)} <span class="ri-sub">in ${esc(b.name)}</span></div>
        <div class="ri-text">${fmt(settings.tr === "NIrV" ? v.nirv : v.nlt)}</div></a>`).join("") + `</div>` : "";
    const gN = noteHits.length ? `<div class="result-group"><h2>Your notes (${noteHits.length})</h2>` +
      noteHits.map(({ b, n }) => `<a class="result-item" href="#/book/${b.id}">
        <div class="ri-title">Note on ${esc(b.name)}</div>
        <div class="ri-text">${fmt(n.slice(0, 140))}${n.length > 140 ? "…" : ""}</div></a>`).join("") + `</div>` : "";
    const none = (bookHits.length + verseHits.length + noteHits.length) ?
      "" : `<div class="no-results">No matches for “${esc(query)}”. Try a book name, a person, a place, or a phrase from a verse.</div>`;
    return `<div class="pagehead"><h1>Search</h1><p>Results for “${esc(query)}” across all 66 books and every quoted verse.</p></div>${gB}${gV}${gN}${none}`;
  }

  /* ---------- state & router ---------- */
  const state = { tab: "all", searchQuery: "" };
  let currentBook = null;
  let noteTimer = null;

  function route() {
    const hash = location.hash || "#/home";
    const m = hash.match(/^#\/book\/([\w-]+)$/);
    window.scrollTo(0, 0);
    closeSettings();
    currentBook = null;
    if (m && byId.has(m[1])) {
      currentBook = m[1];
      render(bookHTML(byId.get(m[1])));
      setNav(null);
    } else if (hash.startsWith("#/overview")) {
      render(overviewHTML());
      setNav("overview");
    } else if (hash.startsWith("#/favorites")) {
      render(favoritesHTML());
      setNav("favorites");
    } else if (hash.startsWith("#/progress")) {
      render(progressHTML());
      setNav("progress");
    } else if (hash.startsWith("#/search/")) {
      state.searchQuery = decodeURIComponent(hash.slice("#/search/".length));
      render(searchHTML(state.searchQuery));
      setNav(null);
    } else {
      render(homeHTML());
      setNav(null);
    }
  }

  function render(html) { view.innerHTML = html; }
  function setNav(key) {
    document.querySelectorAll(".topnav a").forEach(a =>
      a.classList.toggle("active", a.dataset.nav === key));
  }

  /* ---------- global event delegation (bound once) ---------- */
  function rerenderCurrent() {
    if (currentBook) render(bookHTML(byId.get(currentBook)));
    else route();
  }

  view.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-tab]");
    if (tab) {
      state.tab = tab.dataset.tab;
      const q = document.getElementById("searchInput");
      const qv = q ? q.value : "";
      render(homeHTML());
      const ni = document.getElementById("searchInput");
      if (ni) ni.value = qv;
      window.scrollTo(0, 0);
      return;
    }
    const trBtn = e.target.closest("[data-tr]");
    if (trBtn) {
      settings.tr = trBtn.dataset.tr; saveSettings(); applyFont();
      rerenderCurrent();
      return;
    }
    const favBtn = e.target.closest("[data-fav-book]");
    if (favBtn) {
      const id = favBtn.dataset.favBook;
      const i = favorites.books.indexOf(id);
      if (i >= 0) { favorites.books.splice(i, 1); toast("Removed from favorites"); }
      else { favorites.books.push(id); toast("Added to favorites ★"); }
      saveFavs(); rerenderCurrent();
      return;
    }
    const readBtn = e.target.closest("[data-read-book]");
    if (readBtn) {
      const id = readBtn.dataset.readBook;
      if (progress[id]) delete progress[id]; else progress[id] = Date.now();
      saveProgress(); rerenderCurrent();
      return;
    }
    const star = e.target.closest("[data-star-verse]");
    if (star) {
      const ref = star.dataset.starVerse;
      const i = favorites.verses.indexOf(ref);
      if (i >= 0) favorites.verses.splice(i, 1); else favorites.verses.push(ref);
      saveFavs(); rerenderCurrent();
      return;
    }
    if (e.target.closest("#resetProgressBtn")) {
      if (confirm("Reset reading progress? (Notes and favorites are kept.)")) {
        progress = {}; saveProgress(); route();
      }
      return;
    }
    const verseStar = e.target.closest("[data-star-verse-fav]");
    if (verseStar) {
      const ref = verseStar.dataset.starVerseFav;
      const i = favorites.verses.indexOf(ref);
      if (i >= 0) favorites.verses.splice(i, 1); else favorites.verses.push(ref);
      saveFavs(); route();
    }
  });

  view.addEventListener("keydown", (e) => {
    const input = e.target.closest("#searchInput");
    if (input && e.key === "Enter" && input.value.trim().length >= 2) {
      location.hash = "#/search/" + encodeURIComponent(input.value.trim());
    }
  });

  view.addEventListener("input", (e) => {
    const ta = e.target.closest("#noteArea");
    if (!ta || !currentBook) return;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      notes[currentBook] = ta.value; saveNotes();
      const s = document.getElementById("noteSaved");
      if (s) s.textContent = "Saved ✓";
    }, 500);
  });

  view.addEventListener("change", (e) => {
    const cb = e.target.closest("[data-progress-book]");
    if (cb) {
      const id = cb.dataset.progressBook;
      if (cb.checked) progress[id] = Date.now(); else delete progress[id];
      saveProgress(); route();
    }
  });

  /* ---------- settings modal ---------- */
  const modal = document.getElementById("settingsModal");
  function openSettings() { modal.hidden = false; }
  function closeSettings() { modal.hidden = true; }
  function applyFont() {
    document.documentElement.dataset.fs = settings.fs;
    document.querySelectorAll("#fontSizeSeg button").forEach(b =>
      b.classList.toggle("active", b.dataset.fs === settings.fs));
    document.querySelectorAll("#transSeg button").forEach(b =>
      b.classList.toggle("active", b.dataset.tr === settings.tr));
  }
  document.getElementById("settingsBtn").addEventListener("click", openSettings);
  document.getElementById("settingsClose").addEventListener("click", closeSettings);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeSettings(); });
  document.getElementById("fontSizeSeg").addEventListener("click", (e) => {
    const b = e.target.closest("[data-fs]");
    if (b) { settings.fs = b.dataset.fs; saveSettings(); applyFont(); }
  });
  document.getElementById("transSeg").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tr]");
    if (b) { settings.tr = b.dataset.tr; saveSettings(); applyFont(); rerenderCurrent(); }
  });
  document.getElementById("resetDataBtn").addEventListener("click", () => {
    if (confirm("Erase all notes, favorites and progress on this device?")) {
      [LS.fav, LS.prog, LS.notes].forEach(k => localStorage.removeItem(k));
      favorites.books = []; favorites.verses = [];
      progress = {}; notes = {};
      toast("Personal data erased");
      route();
    }
  });

  /* ---------- back button ---------- */
  const backBtn = document.getElementById("backBtn");
  backBtn.addEventListener("click", () => history.back());
  function updateBackBtn() { backBtn.hidden = (location.hash || "#/home") === "#/home"; }

  /* ---------- offline & PWA ---------- */
  const offlineBadge = document.getElementById("offlineBadge");
  const updateOnline = () => { offlineBadge.hidden = navigator.onLine; };
  window.addEventListener("online", updateOnline);
  window.addEventListener("offline", updateOnline);
  updateOnline();

  let deferredPrompt = null;
  const installBtn = document.getElementById("installBtn");
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); deferredPrompt = e; installBtn.hidden = false;
  });
  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null; installBtn.hidden = true;
  });
  window.addEventListener("appinstalled", () => { installBtn.hidden = true; toast("Bible Study installed ✓"); });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").then((reg) => {
        const badge = document.getElementById("swBadge");
        if (badge) badge.textContent = "Offline-ready ✓";
      }).catch(() => { /* service worker optional (e.g. file://) */ });
    });
  }

  /* ---------- boot ---------- */
  applyFont();
  window.addEventListener("hashchange", () => { route(); updateBackBtn(); });
  route();
  updateBackBtn();
})();
