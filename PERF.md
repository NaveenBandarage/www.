# Lighthouse performance work — December 2026

Goal: Lighthouse Performance 100 on mobile and desktop (median of 3 runs)
against a local production build, without changing how the site looks.
Accessibility, Best Practices, and SEO must not drop below baseline.

Local production build (`bun run build`, `next start -p 4173`), Next.js 15.5.29,
Lighthouse 13.6.0, Chrome 161 headless. Measurements are lab scores: they do not
establish deployed Core Web Vitals.

## Baseline (before changes)

Full reports: `.lh/full-baseline-mobile.report.{json,html}` and
`.lh/full-baseline-desktop.report.{json,html}` (local artifacts ignored by Git).

| Page | Mobile perf (1 run) | Desktop perf (1 run) | Accessibility | Best Practices | SEO |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/` | 100 | 100 | 96 | 96 | 92 |
| `/blog` | 100 | 100 | 86 | 96 | 100 |
| `/blog/everything-is-a-lot` | 96 | 100 | 92 | 96 | 100 |
| `/about` | 96 | 100 | 91 | 96 | 100 |
| `/books` | 100 | 99 | 96 | 96 | 100 |
| `/movies` | 97 | 100 | 96 | 96 | 100 |
| `/gallery` | 96 | 100 | 96 | 96 | 100 |
| `/photos` | 98 | 100 | 96 | 96 | 100 |

Homepage full report (mobile): FCP 725 ms, LCP 725 ms, TBT 13 ms, CLS 0.0004.
`.lh.sh http://localhost:4173/` baseline medians: **mobile 100, desktop 100**
(runs saved in `.lh/mobile-{1,2,3}.json` and `.lh/desktop-{1,2,3}.json`).

Remaining mobile findings on pages below 100 (simulated mobile metrics):

- `/about`: LCP 2732 ms (observed 807 ms). LCP element is body copy inside
  `ScrollReveal`, which server-renders `opacity:0; translateY(18px)` and waits
  for hydration plus the reveal animation.
- `/blog/everything-is-a-lot`: LCP 2783 ms (observed 896 ms). Same
  `ScrollReveal` pattern in `BlogLayout`.
- `/movies`: LCP 2556 ms (observed 117 ms). LCP poster has `loading="lazy"` in
  server HTML and is only switched to eager/low priority after hydration and
  an `IntersectionObserver` callback.
- `/gallery`: LCP 2718 ms (observed 187 ms). LCP image is preloaded but lacks
  `fetchpriority=high`, so Lantern simulates it behind other requests.
- `/photos`: LCP 2342 ms (observed 63 ms). LCP image is preloaded but lacks
  `fetchpriority=high`; CLS 0.0197.
- Secondary findings: render-blocking CSS/JS on all pages, unused CSS/JS,
  legacy JavaScript bundle (already present on the 100-scoring pages too).

### Design lock baseline

- `design-lock.spec.ts` covers `/`, `/blog`, `/about`, `/books`, `/movies`,
  `/gallery` at 390×844 and 1440×900 (full-page screenshots), plus interactions:
  theme toggle persistence, blog year tabs, footer More menu, movies year
  dialog, gallery arrow keys, and Escape-skipping the signature intro.
- `playwright.config.ts` uses `reducedMotion: "reduce"` for deterministic
  screenshots (intro bypassed, galleries paused, transitions instant) and
  masks the footer's current-time region, which is clock-dependent.
- Baseline recorded with `URL=http://localhost:4173 npx playwright test
  design-lock.spec.ts --update-snapshots`; re-run without the flag: **18/18
  passed**. Snapshots live in `design-lock.spec.ts-snapshots/` and are fixed
  from here on. `maxDiffPixelRatio: 0.001`. The movies page waits for lazy
  remote posters (some are external Amazon URLs) and ignores hidden dialog
  images.
- A run of 18 tests takes about 1.1 minutes, mostly from `/movies` poster loads.

## Stack research notes

- Framework: **Next.js 15.5.29**, Pages Router, React 18.3.1, built with Bun
  (packageManager `bun@1.4.4`; local Bun 1.5.0 used for installs) and deployed
  on Vercel. Framer Motion 12.43.0 (`LazyMotion` + `m`), Lenis 1.3.27, Tailwind
  CSS 3.4.19, Sharp 0.35.5.
- Fonts: the current site uses a **system font stack** (`--sans-font:
  system-ui, ...`); no `@font-face` or remote font requests. Unused `.woff2`
  files remain in `public/` but are not requested. No font change needed.
- Images: `next.config.js` already sets `images.formats: ["image/avif",
  "image/webp"]`.
  - Official `next/image` docs (v15): `priority` preloads the image and
    disables lazy loading; it should be used for above-the-fold/LCP images.
    `fetchPriority` is forwarded to the underlying `<img>` and the preload
    link. <https://nextjs.org/docs/15/app/api-reference/components/image>
  - Image configuration docs (v15): AVIF encodes slower on first request but
    is smaller; WebP is recommended for most use cases. Cache TTL and disk
    cache options. <https://nextjs.org/docs/15/app/api-reference/config/next-config-js/images>
  - MDN `fetchPriority` (Baseline 2024): `high` / `low` / `auto` hint.
    <https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/fetchPriority>
- Scripts: official `next/script` docs list `afterInteractive` (analytics,
  default) and `lazyOnload` (idle-time/low-priority). Existing Vercel
  Analytics/Speed Insights load after hydration; no third-party script is
  render-blocking. <https://nextjs.org/docs/15/app/api-reference/components/script>
- No major-version upgrades were made. No `npx lighthouse@latest` was used so
  results stay on the repository's pinned Lighthouse 13.6.0; `.lh.sh` calls
  `npx --no-install lighthouse`.
- Existing repo performance review (Oct 29, 2026): `docs/performance-review.md`
  and `.lighthouseci/performance-review-2026-10-29/`.

## Fix log

### Fix 1 — Keep reveal content visible in SSR (`ScrollReveal`)

`ScrollReveal` previously rendered `opacity:0; translateY(18px)` in server
HTML, so above-the-fold copy on `/about`, blog posts, `/links`, and `/fun`
could not paint until hydration plus the reveal animation. It now keeps
opacity at 1 and animates only the brief upward slide, matching the site's
"content visible while it moves" animation guidance. Final layout and motion
direction are unchanged.

- Design lock + interactions: **18/18 passed** (`design-lock.spec.ts`).
- `.lh.sh http://localhost:4173/about`: **mobile median 96 → 100**,
  **desktop median 100 → 100**.
- Remaining mobile findings on `/about`: render-blocking CSS/JS, unused CSS,
  legacy JavaScript (same as the already-100 homepage).

### Fix 2 — Give the gallery hero image high fetch priority

`/gallery` preloaded its active photo with `next/image` `priority` but without
`fetchPriority="high"`, so Lighthouse's `lcp-discovery-insight` failed and
Lantern simulated the image behind other requests. The initial active photo
now uses `priority={activeIndex === 0}` and
`fetchPriority={activeIndex === 0 ? "high" : "auto"}`. No visual change.

- Design lock + interactions: **18/18 passed**.
- `.lh.sh http://localhost:4173/gallery`: **mobile median 96 → 99**,
  **desktop median 100 → 100**. LCP 2718 ms → ~2256 ms simulated
  (observed LCP 41–70 ms); `lcp-discovery-insight` now passes.
- Still short of 100 on mobile: 48 gallery thumbnails are requested at
  `sizes="10vw"` (~96w, ~140 KiB total) while the strip displays each at
  ~8–30 px wide, competing for simulated bandwidth.

### Fix 3 — Size gallery thumbnails to the strip

Each thumbnail in the bottom strip is `flex-1`, so with 48 photos it displays
at roughly 8 px (mobile) to 30 px (desktop), but `sizes="10vw"` asked for 96w
images. Thumbnails now use `sizes={`${100 / entries.length}vw`}` and
`fetchPriority="low"`, so the browser picks 16w/32w images. Image transfer
dropped from ~154 KiB to ~86 KiB on mobile. An `overrideSrc` 750w experiment
did not improve simulated LCP and was reverted.

- Design lock + interactions: **18/18 passed** (thumbnail pixels match).
- `.lh.sh http://localhost:4173/gallery`: **mobile median 99**,
  **desktop median 100** (LCP ~2.25 s simulated, 45–58 ms observed).
- Image bytes are no longer the limiter; see the image-LCP blocker below.

