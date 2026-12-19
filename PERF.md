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

### Fix 4 — Mark the photos LCP image high priority

`/photos` already used `priority` for its first three thumbnails, which
preloads them, but Next.js 15.5 only forwards `fetchPriority` to the `<img>`
and preload link when passed explicitly. The first photo now also has
`fetchPriority="high"`.

- Design lock: `/photos` added to the locked pages; **20/20 passed**.
- `.lh.sh http://localhost:4173/photos`: mobile median 98 → 98
  (LCP 2342 → ~2335 ms simulated; observed LCP 59–67 ms),
  desktop median 100 → 100. `lcp-discovery-insight` now passes
  (`priorityHinted=true`).
- The page still fetches 32 thumbnail images (~304 KiB) during load; even
  blocking all of the site's own JS leaves it at 99 (see below).

### Fix 5 — Server-render the first movies poster as the LCP image

`/movies` switched the first visible poster from lazy to eager only after
hydration via `IntersectionObserver`, and then gave it `fetchPriority="low"`.
The first poster-bearing film in the newest year now gets `priority` and
`fetchPriority="high"` in server HTML; nearby preloaded posters keep
`loading="eager"` with low priority.

- Design lock + interactions: **20/20 passed**.
- `.lh.sh http://localhost:4173/movies`: mobile median 97 → 97
  (observed LCP 117 → 75–93 ms; simulated LCP ~2.56 s),
  desktop median 100 → 100. `lcp-discovery-insight` now passes all checks.
- Still capped by the image-LCP simulator floor plus 53 KiB of server HTML
  (all 150+ film cards are duplicated inside closed `<dialog>` elements) and
  ~298 KiB of preloaded posters.

### Blocker — image-LCP pages cap at 99 mobile under Lighthouse 13.6 simulation

Lighthouse's Lantern simulator (`LargestContentfulPaint.getOptimisticGraph`)
uses `isNotLowPriorityImageNode` for pages whose LCP element is an image.
Unlike the text-LCP path (which reuses the FCP graph and excludes non-render
blocking scripts), this graph includes any network/CPU node that finished
before the observed LCP — including Next.js's deferred runtime scripts
(`framework`, `main`, `_app`).

Trace/debug evidence on `/gallery`:

- Observed LCP 45–62 ms; scripts evaluate at ~39–64 ms, inside a main-thread
  task that starts before the LCP cutoff, so they stay in the simulated graph.
- Simulated LCP is dominated by `framework` (45.6 KiB), `main` (40.3 KiB),
  `_app` (40.0 KiB), CSS (16.8 KiB) and the hero image (34.7 KiB), ending at
  ~2.25 s.
- Experiments with `--blocked-url-patterns`:
  - block all `_next/static/chunks`: LCP **1681 ms**, perf **100**
  - block `_app` + page/shared chunks: LCP **2041 ms**, perf **99**
  - block `framework` only: LCP **2032 ms**, perf **99**
  - block `main` only: LCP **2056 ms**, perf **99**

So even removing all of the site's own JavaScript leaves the Next.js
runtime + CSS + image floor at ~2.03 s (perf 99). Reaching 100 on `/gallery`,
`/photos`, `/movies` (and `/outfits`/`/uses`, whose LCP is an image or
animated scene fallback) requires one of these decisions from the owner:

1. Change the LCP element to text (visual/design change), or
2. Remove/defer Next.js runtime scripts/hydration on those routes
   (architecture change; breaks interactivity), or
3. Accept 99 mobile on image-LCP routes while desktop is 100.

### Fix 6 — Move the walking scene's setup off the critical path (`/uses`)

Baseline `/uses` was 89 mobile with 362 ms TBT, 1.36 s bootup time, and
2558 ms simulated LCP. Profiling in Chromium/SwiftShader showed one 508 ms
setup task (24 echo history frames rendered synchronously inside `resize()`)
followed by 60–100 ms animation-frame tasks.

- The first fallback illustration now has `priority` and `fetchPriority="high"`
  so the visible image is the LCP hint.
- Echo history frames are now built one per macrotask instead of all inside
  `resize()`; the main figures render immediately and echoes fill in on the
  following tasks. Cancellation handles resize/dispose.
- The WebGL cloth scratch surface starts at 128 px instead of 512 px, clears
  only the needed rectangle with a scissor, and reuses its vertex buffer.
  Rendered pixels match the baseline snapshots.
- Design lock now also covers `/uses` and `/outfits` (**24/24 passed**);
  `walkAndLoad` ignores `visibility:hidden` lazy images so hidden fallbacks do
  not stall the screenshot helper.

Measured long tasks in Playwright on `/uses`: one 99 ms task (down from a
508 ms task plus 60–100 ms per-frame tasks). `.lh.sh
http://localhost:4173/uses`: **mobile 89 → 98** (TBT 362 → 1–12 ms; LCP
2558 → 2337 ms simulated, 49–73 ms observed; TBT audit score 1.0),
**desktop 100 → 100**. The remaining gap is the image-LCP simulator floor
described above (the fallback image is the LCP element).

### Fix 7 — Preload the outfits LCP images

`/outfits` lazy-loaded the first wardrobe-piece images (the LCP candidates).
The first two wardrobe thumbnails (the mobile first row) now use `priority`
and `fetchPriority="high"`; the first outfit image is prepared the same way
for when outfit photos are added.

- Design lock: `/outfits` @ 390 and 1440 **passed**.
- `.lh.sh http://localhost:4173/outfits`: **mobile 93 → 99**,
  **desktop 100 → 100**. Remaining gap is the image-LCP simulator floor.

### Fix 8 — Render movies "View all" dialogs only when open

`/movies` server-rendered every film card twice: once in its year row and
again inside a closed `<dialog>`. The dialog contents now mount only while
the dialog is open (opened/closed via an effect), cutting server HTML by
about half (gzip document ~53 KiB → ~31 KiB, 154 instead of 308 movie cards
in initial DOM) and removing hidden duplicate images from hydration.

- Design lock: `/movies` @ 390 and 1440 **passed**; dialog open/close
  interaction passes.
- `.lh.sh http://localhost:4173/movies`: **mobile 97 → 98**
  (FCP 994 → ~850 ms, TBT 40 → 15 ms, LCP 2566 → ~2430 ms simulated),
  **desktop 100 → 100**. Remaining gap is the image-LCP simulator floor plus
  the preloaded poster set.

## Final summary (December 19, 2026)

Local production build (`next start -p 4173`, Next.js 15.5.29, Lighthouse
13.6.0). Performance is the median of 3 mobile and 3 desktop runs per route
(saved in `.lh/final-*/`). Category columns are a final single mobile run
(`.lh/final-cat-*.json`); baseline values are in the table at the top.

| Route | Mobile perf before → after | Desktop perf before → after | Final a11y / BP / SEO |
| --- | ---: | ---: | --- |
| `/` | 100 → **100** | 100 → **100** | 96 / 96 / 92 (unchanged) |
| `/blog` | 100 → **100** | 100 → **100** | 86 / 96 / 100 (unchanged) |
| `/blog/everything-is-a-lot` | 96 → **100** | 100 → **100** | 92 / 96 / 100 (unchanged) |
| `/about` | 96 → **100** | 100 → **100** | 91 / 96 / 100 (unchanged) |
| `/books` | 100 → **100** | 99 → **100** | 96 / 96 / 100 (unchanged) |
| `/links` | 100 → **100** | 100 → **100** | 91 / 96 / 100 |
| `/fun` | 100 → **100** | 100 → **100** | 100 / 96 / 100 |
| `/agents` | 100 → **100** | 100 → **100** | 97 / 96 / 100 |
| `/gallery` | 96 → **99** | 100 → **100** | 96 / 96 / 100 (unchanged) |
| `/photos` | 98 → **98** | 100 → **100** | 96 / 96 / 100 (unchanged) |
| `/movies` | 97 → **98** | 100 → **100** | 96 / 96 / 100 (unchanged) |
| `/uses` | 89 → **98** | 100 → **100** | 96 / 96 / 100 (unchanged) |
| `/outfits` | 93 → **99** | 100 → **100** | 96 / 96 / 100 (unchanged) |

`/links`, `/fun`, `/agents` were checked at 100 after the reveal fix; they
were not individually baselined before it. All Accessibility, Best Practices,
and SEO scores are equal to or above baseline. Full final home report:
mobile and desktop **100 / 96 / 96 / 92** (`.lh/final-full-home-*.report.*`).

### Kept fixes and gains

1. **Reveal content visible in SSR** (`ScrollReveal`): removes `opacity:0`
   hydration gate; retains slide-up motion. `/about` 96 → 100, blog post
   96 → 100; also unblocks `/links` and `/fun`.
2. **Gallery hero high fetch priority**: fixes `lcp-discovery-insight`;
   mobile 96 → 99.
3. **Gallery thumbnails sized to strip + low priority**: image transfer
   154 KiB → 86 KiB; visual lock passes; mobile stays 99.
4. **Photos LCP image high priority**: discovery hint passes; mobile 98.
5. **Movies LCP poster priority in SSR**: eager high-priority poster;
   observed LCP 117 → ~85 ms; discovery hint passes; mobile 97.
6. **Uses scene setup off critical path**: echo frames built one per task,
   smaller scissored WebGL scratch surface, reused vertex buffer, high-priority
   fallback image. TBT 362 → ~2 ms, long tasks 508 ms + 60–100 ms/frame → one
   99 ms task; mobile 89 → 98.
7. **Outfits LCP images preloaded**: mobile 93 → 99.
8. **Movies dialogs rendered only when open**: gzip document ~53 → ~31 KiB,
   duplicate cards halved; TBT 40 → 15 ms; mobile 97 → 98.

Commits: `perf: record baseline design lock and Lighthouse harness`,
`perf: keep reveal content visible in SSR`, `perf: give gallery hero high
fetch priority`, `perf: size gallery thumbnails to strip`,
`perf: mark photos LCP image high priority`, `perf: server-render movies LCP
poster priority`, `perf: move uses walking-scene setup off critical path`,
`perf: preload outfits LCP images`, `perf: render movies dialogs only when
open`.

### Design lock notes

- 24 tests pass: full-page screenshots of `/`, `/blog`, `/about`, `/books`,
  `/movies`, `/gallery`, `/photos`, `/uses`, `/outfits` at 390×844 and
  1440×900 (`maxDiffPixelRatio: 0.001`), plus theme persistence, blog year
  tabs, footer More menu, movies dialog, gallery arrow keys, and intro Escape
  skip.
- Screenshots use `reducedMotion: "reduce"` (intro bypassed, gallery paused,
  transitions instant); the footer current-time region is masked because it is
  clock-dependent; hidden lazy images are ignored while waiting for assets.
  No other masks.
- Baseline snapshots were committed before app changes; `/photos`, `/uses`,
  and `/outfits` were added to the lock (with snapshots taken before their
  fixes) and the full suite stayed green after every kept fix.

### Open blockers / decisions needed

1. **Image-LCP routes cannot reach 100 mobile under Lighthouse 13.6's
   simulator without a design or architecture decision** (detailed above):
   `/gallery` 99, `/photos` 98, `/movies` 98, `/uses` 98, `/outfits` 99;
   all are 100 desktop. Even blocking all site JS leaves the Next.js runtime
   floor at ~2.03 s (99). Options: change LCP to text (visual change), remove
   or defer Next runtime hydration on these routes (architecture change), or
   accept 99 mobile / 100 desktop.
2. **`/memory` reports NO_FCP** in Lighthouse because it is an iframe-only
   experiment (`/memory-explorer/index.html` paints inside the iframe; the
   main frame paints no content). It is excluded from the key-page list but
   needs a decision if it should be scored (it is generated by
   `bun run build:memory`).
3. **Deployed PageSpeed score was not available**: the public PageSpeed
   Insights API returned `Quota exceeded` for both strategies, and these
   changes are local (not deployed). Deploying is needed to measure the real
   deployed score and production Core Web Vitals.
4. Remaining non-blocking findings on 100-scoring pages are render-blocking
   CSS (~250 ms simulated), unused CSS, and legacy JS (same baseline); they do
   not reduce the score but could be addressed separately.

Validation: `bun run typecheck`, `bun run lint`, production build, design lock
**24/24**, and all final Lighthouse runs pass. `.lh.sh` uses the pinned local
Lighthouse 13.6.0 (`npx --no-install lighthouse`) rather than `@latest` so
results are not affected by implicit major upgrades.

