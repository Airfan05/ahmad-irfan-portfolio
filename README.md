# Ahmad Irfan Portfolio

A single static portfolio page for Ahmad Irfan, a computer science student at Universiti Teknologi PETRONAS. It presents selected projects, a short method section, study details and contact links with no framework and no build step. The same files ship as an installable PWA and as Windows and Android wrappers.

## How it flows

1. `data/projects.js` holds the profile copy and one record per project.
2. `assets/app.js` renders the project cards, category chips, search results, dialog, theme toggle and contact section from that data.
3. The hero avatar blends eight gaze frames with pointer position, blinks on its own and cycles reactions on click or tap. Motion turns off under `prefers-reduced-motion`.
4. `manifest.webmanifest` and `sw.js` register the service worker and cache the page for offline use.
5. `tools/sync_dist.mjs` copies the publish list into `dist/`, the Android assets folder and the Windows wrapper folder before a deploy or app build.

## Architecture

The site is plain HTML, CSS and JavaScript. `index.html` holds the page structure, `assets/styles.css` holds design tokens and themes, and `assets/app.js` handles interaction. Fonts, avatar frames, the portrait and the resume live under `assets/`. `icons/` holds the PWA icons.

The wrappers live under `native/`. `native/windows/PortfolioApp` is a .NET 9 WinForms app that embeds the site as resources and shows it in WebView2. `native/android` is a WebView activity that loads the bundled files from `assets/www` and opens external links in the system browser. The checked in source omits built executables and asset copies. Run `node tools/sync_dist.mjs` to create the asset folders before building either wrapper.

`tools/` also holds a headless Chrome gate and two wrapper checks. `tools/verify_site.mjs` checks layout, search, dialog focus, theme persistence, contrast, tap targets, avatar tracking, reduced motion, manifest, icons and service worker.

## Run it

Open `index.html` directly or serve the folder:

```powershell
python -m http.server 8090
```

The live page is at [ahmad-irfan-portfolio.pages.dev](https://ahmad-irfan-portfolio.pages.dev/).

## Checks

The static page passed the headless Chrome gate on the live URL at 1440 and 390 pixels wide, and the Windows wrapper passed its launch check. Run `node tools/verify_site.mjs --width 1440 --height 1000` after changes. Built executables, the APK, screenshots and run reports are not tracked.
