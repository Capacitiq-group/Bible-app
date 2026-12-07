# Bible Study — offline PWA

A fully offline, installable study companion covering **all 66 books of the Bible**.
For every book it includes: author information, when & where it was written, historical
background, major themes (in detail), key people, key places, major events, lessons about
God and Jesus, a memory verse, and important scriptures — quoted in the **NLT** and **NIrV**.

No accounts. No backend. No build step. Just static files.

## Features

- **66 book study pages** — author, dates & location of writing, background, themes,
  people, places, events, lessons about God and Jesus, memory verse, important scriptures.
- **NLT + NIrV for every verse** — switch globally (NLT / NIrV / both) in settings or on any book page.
- **Bible Overview page** — the Bible's big story in six acts, OT/NT structure, a timeline of
  key eras, four suggested reading paths, and translation/copyright info.
- **Verse of the day** on the home screen (rotates through the 66 memory verses).
- **Search** across book names, authors, themes, people, places, events and every quoted verse (and your own notes).
- **Favorites** — star books and verses.
- **Progress tracking** — mark books studied; per-section progress bars and a full checklist.
- **Private notes** per book, saved automatically.
- **Installable PWA** — works offline after first visit (service worker + web app manifest),
  "Read full chapter" buttons open BibleGateway when online.
- Responsive parchment design — phone, tablet, and desktop.

## Run locally

Any static file server works:

```bash
cd bible-study
python3 -m http.server 8080
# open http://localhost:8080
```

Opening `index.html` directly from disk also works for browsing, but service-worker
features (offline install) need a real server (or a deployment).

## Deploy to Vercel

Option A — dashboard: go to [vercel.com/new](https://vercel.com/new), drag-and-drop this
`bible-study` folder (or push it to a GitHub repo and import it). Vercel auto-detects a
static project — **no build command, no output directory needed**.

Option B — CLI:

```bash
npm i -g vercel
cd bible-study
vercel --prod
```

That's it — the app is served as static files with HTTPS, which is all a PWA needs.

## Copyright notes (important)

This app **quotes** verses (memory verse + three key verses per book = 264 verse slots per
translation), which stays within the standard quotation allowances of both publishers:

- **NLT** — Scripture quotations marked NLT are taken from the Holy Bible, New Living
  Translation, copyright © 1996, 2004, 2015 by Tyndale House Foundation. Used by permission
  of Tyndale House Publishers, Inc., Carol Stream, Illinois 60188. All rights reserved.
  (Tyndale permits quotation of up to 500 verses with proper attribution, without written
  consent, when the verses do not amount to a complete book or 50% of a work.)
- **NIrV** — Scripture taken from the Holy Bible, New International Reader's Version®
  (NIrV®), copyright © 1995, 1996, 1998, 2014 by Biblica, Inc.™ Used by permission of
  Biblica, Inc.™ All rights reserved worldwide. (Biblica permits quotation of up to 500
  verses with proper attribution for non-commercial use.)

The full attribution statements are embedded in the app footer and the Overview page, as
both publishers require. If you ever extend the app to quote more than 500 verses per
translation, or bundle longer passages, obtain written permission from Tyndale House
Publishers (NLT) and Biblica (NIrV) first. This project is intended for personal,
non-commercial Bible study.

## Project structure

```
bible-study/
├── index.html            # app shell (all views rendered by app.js)
├── styles.css            # parchment theme
├── app.js                # router, views, search, favorites, progress, notes, PWA logic
├── js/data/books.js      # 66-book study dataset + overview content (generated)
├── sw.js                 # service worker: offline cache
├── manifest.webmanifest  # PWA manifest
├── icons/                # app icons (192, 512, maskable, apple-touch, favicon)
└── README.md
```

Your personal data (notes, stars, progress) lives only in the browser's localStorage on
your device — nothing is ever sent anywhere.
