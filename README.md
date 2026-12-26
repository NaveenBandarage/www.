# WWW.

This is the website of a person called Naveen.

Use Node.js 22.19 or newer (CI uses Node.js 24) and Bun 1.4.4. The Bun
lockfile uses version-scoped security overrides that older Bun releases cannot
read. Run `bun upgrade` if your installed version is older.

```sh
bun install --frozen-lockfile
bun run dev
```

Before shipping changes, run `bun run lint`, `bun run typecheck`,
`bun run build`, and `bun run audit`. To refresh dependencies, use `bun update`,
then run `npm install --package-lock-only --ignore-scripts` to synchronize the
npm audit lockfile and repeat the checks.

`bun run lighthouse` audits the production build with installed Chrome and
writes HTML and JSON reports to `.lighthouseci/`. It starts and stops its own
server on port 4173, runs three mobile audits per route, and reports median
scores against `lighthouserc.js`. CI uploads these reports as workflow artifacts.
Use `LIGHTHOUSE_BASE_URL` to audit an already-running server or
`LIGHTHOUSE_RUNS=1` for a quick local check.

## Photo gallery

`data/gallery-photos.json` is the shared source for `/photos`, individual photo
pages, and the memory explorer. The gallery shows thumbnails without visible
titles; each photo opens its own detail page with only the supplied metadata.
Image descriptions identify photos for screen readers. Camera filenames are
kept in stable image paths and URLs, rather than used as titles or captions.

Add a photo and its optional camera details with:

```sh
bun run photos:add -- /path/to/photo.jpg \
  --title "Photo title" --alt "Describe the photograph" \
  --location "New York" --coordinates "40.7128, -74.0060" \
  --camera "FUJIFILM X100VI" --exposure "f/2 1/250s 0 EV" --iso "400" \
  --date "2026-11-30"
```

For existing photos, add `location`, `coordinates`, `camera`, `focalLength`,
`exposure`, `iso`, or `date` to their record in the JSON file. Only supplied
details appear. The add-photo command also accepts `--focal-length "23 mm"`.
The add-photo command does not extract EXIF or GPS automatically. Metadata
recovered from originals must be matched to the actual image before importing;
camera filenames can repeat. Preserve the camera's recorded date without
assuming a time zone. Estimates requested by the photographer are stored with
`settingsEstimated: true` or `locationApproximate: true`, plus a `settingsNote`
or `locationNote` explaining their basis. Exposure and ISO estimates are
illustrative settings, not recovered EXIF. Approximate coordinates identify an
inferred area, not an exact shooting position. Keep unknown dates absent.
These qualifications appear on the detail page and stay in the memory source.
Rebuild memory with `bun run build:memory` after editing the collection.

## Images in blog posts

Put images in `public/blog/` (a folder per post keeps them organized), then use
the built-in `BlogImage` component in the MDX post:

```mdx
<BlogImage
  src="/blog/everything-is-a-lot/photo.jpg"
  alt="A description of the photo"
  width="1600"
  height="1200"
/>
```

Use the image's actual pixel dimensions and a meaningful description. Add
`priority` to load an image early when it appears at the top of a post.

## Image optimization

The build generates responsive WebP files for JPEG, PNG, WebP, and AVIF images
in `public/gallery/`, `public/blog/`, `public/uses/`, `public/outfits/`, and
`public/books/`, plus small variants for raster files directly under
`public/`. Commit the source image. The generated files are recreated on
deployment and served directly, with no Vercel image transformations.

For new components that display these images, use `SiteImage` and set
`sizes` to match the displayed width when it varies by screen size. Blog posts
get the same behavior through `BlogImage`. If you add an image while the dev
server is already running, use `bun run build:images` to refresh the variants.
SVGs, animations, regular Markdown images, and third-party images load from
their source URLs. IMDb posters use the provider's smaller variants.

## Spotify now playing

The bottom-right text shows “Naveen is vibing to [song]” during playback, or
“Naveen last vibed to [song] 5 minutes ago” using Spotify's last-played timestamp.
Phrases change randomly when the song or playback status changes, with an
occasional shimmer that respects reduced motion. The text stays hidden until
Spotify is configured and returns a track. Visitors never need to sign in.

1. Create an app in the [Spotify developer dashboard](https://developer.spotify.com/dashboard).
   Enable Web API and register `http://127.0.0.1:4387/callback` as the redirect URI.
   Spotify currently requires the owner of a development-mode app to have Premium.
2. Run `bun run spotify:connect` in your terminal. Paste the app's Client ID and
   Client Secret when prompted (secret input is hidden). If credentials are
   already loaded from `.env.local`, press Enter to reuse them.
3. Open the printed URL and authorize your own Spotify account. The helper
   generates your refresh token and saves all three credentials to `.env.local`
   automatically, preserving other environment variables. It requests
   `user-read-currently-playing` and `user-read-recently-played` access.
4. Restart the development server. For production, add all three `SPOTIFY_`
   variables to your Vercel project's environment variables and redeploy.

Keep these variables server-side (no `NEXT_PUBLIC_` prefix). The API caches
Spotify responses and the card polls every 20 seconds in visible tabs. Private
sessions, ads, or unavailable Spotify responses may leave the card hidden.
Run `bun run test:spotify` for the mocked Spotify API checks.

**Never commit `.env.local`.** It contains your Spotify secrets and is already
listed in `.gitignore`. Commit the setup script; configure production secrets
in Vercel separately.

See Spotify's [authorization flow](https://developer.spotify.com/documentation/web-api/tutorials/code-flow),
[redirect URI requirements](https://developer.spotify.com/documentation/web-api/concepts/redirect_uri),
and [development-mode requirements](https://developer.spotify.com/documentation/web-api/concepts/quota-modes).

## Japanese movie posters

Set `TMDB_API_KEY` to a TMDB API key in `.env.local` and in the Vercel project environment, then restart or redeploy. The key stays on the server. Search results show Japanese-language posters when they are available in TMDB.

### Homepage update message

Set `SITE_UPDATE_PATH` to the changed page’s path (for example, `/photos`) and
`SITE_UPDATE_MESSAGE` to the announcement text before a production deployment
from `main`. The homepage banner links to that path and is hidden when no valid
site path is configured. Use `/?previewUpdate` in development to try it.
