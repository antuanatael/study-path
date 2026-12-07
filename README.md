# Study Path

Standalone, installable (PWA) version of Antua's Study Path: six subjects, animated lessons, quizzes, spaced review, streaks, the MBA degree map, and the DSCR calculator. Works fully offline after the first load; progress is stored in `localStorage` with JSON export/import on the home screen.

## Develop
```
npm install
npm run dev        # local dev server
npm run build      # type-check + production build into dist/
npm run preview    # serve dist/
npm run icons      # regenerate app icons (needs Python + Pillow)
```

All asset paths are relative (`base: "./"`), so `dist/` can be hosted at a domain root or any subpath (e.g. GitHub Pages `/study-path/`).

## Deploy (GitHub Pages)
Push to `main` on GitHub, then in the repo: Settings → Pages → Source: **GitHub Actions**. The workflow in `.github/workflows/deploy.yml` builds and publishes `dist/`.

## Install on iPhone
Open the site in Safari → Share → **Add to Home Screen**.

## Layout
- `src/App.tsx` – the app (content, visuals, quiz, review, degree map, DSCR calculator, backup)
- `src/kit.tsx` – hooks re-export, light/dark theme tokens (prefers-color-scheme), `Page`/`Section`/`Equation`
- `vite.config.ts` – build config + generated service worker (`sw.js`) that precaches every built file
- `public/` – `manifest.json` and icons
- `scripts/` – icon generator and headless smoke/walk tests
