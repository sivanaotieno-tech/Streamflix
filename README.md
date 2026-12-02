# Streamivio

Streamivio is a movie, TV, anime, documentary, kids/family and reality-entertainment discovery platform. Stories worth discovering. Movies, series, anime and more — all in one place. The website is built with Next.js and the standalone catalog/playback API is Python.

## Catalog database (no Supabase)

The Python API uses `pymoviedb-service/data/catalog.json` as its bundled catalog database. The file stores each title's description, year, genres, country, age rating, poster URL and optional authorized playback URL.

To add or update titles, edit that JSON file and commit the change to GitHub. Vercel then redeploys the catalog. The API is read-only at runtime because Vercel serverless functions do not offer durable writable local filesystems.

### Title fields

- `id`, `title`, `overview`, `year`, `rating`, `type`
- `genres`, `country`, `age_rating`
- `poster_url`: public HTTPS poster artwork URL that you own or are licensed to use
- `video_url`: authorized HTTPS MP4 or HLS (.m3u8) media URL
- `published`: set false to hide a record from the public API

Posters are referenced by URL; this repository does not currently host poster image files. Full-length videos should be stored with a licensed video hosting/CDN provider. The API stores and returns your configured playback URL, rather than trying to store movie files inside Vercel.

## Python API

Public API routes are configured in `vercel.json` and routed to `pymoviedb-service/server.py`.

| Endpoint | Purpose |
| --- | --- |
| `GET /health` | Health check |
| `GET /catalog` | Search and filter the JSON catalog |
| `GET /categories` | Category counts |
| `GET /genres` | Genres in the catalog |
| `GET /featured` | Highest-rated titles |
| `GET /title?id=m-matrix` | Local title details |
| `GET /playback?id=m-matrix` | Returns configured playback URL when available |
| `GET /search?q=matrix&type=movie` | Optional IMDb metadata lookup |
| `GET /popular?type=movie` | Optional IMDb popular list |

Examples:
- `/catalog?type=movie`
- `/catalog?type=anime&genre=adventure`
- `/catalog?q=space&limit=20&offset=0`
- `/playback?id=m-matrix`

### Per-title details API

The Next.js app also exposes `GET /api/title` for the selected title. For example:

```text
/api/title?id=m-matrix&title=The%20Matrix&type=movie
```

The response returns a `title` object with a consistent shape for the detail dialog: synopsis, release year, genres, poster, rating, age rating, runtime, cast/directors when available, cast member image URLs when supplied by the metadata service, and resolved IMDb/TMDB identifiers. Catalogue records inherit IMDb IDs from matching imported IMDb records where possible; otherwise title pages resolve an exact IMDb title/year before requesting credits. The route enriches titles with server-side metadata when the Python metadata service is configured and safely falls back to the local catalogue when enrichment is unavailable. `metadata_available` makes that distinction explicit. Movie and TV detail pages display available cast names and portraits; missing portraits use initials instead. IMDb credits and portraits require the configured metadata service to return those fields. Game records use the same detail API but remain discovery listings and are not presented as playable video streams.

## Expanded IMDb catalogue

Streamivio now merges its hand-curated titles with a generated IMDb chart catalogue. The importer uses the MIT-licensed [hooshid/imdb-scraper](https://github.com/hooshid/imdb-scraper) PHP library and imports IMDb's Top 250 Movies and Top 250 TV charts (up to 500 chart entries before duplicate removal). The original hand-curated records take precedence when a title/year already exists.

- Generated data: `app/data/imdb-catalog.ts`
- Importer: `catalog-importer/import.php`
- Dependency: `hooshid/imdb-scraper` via Composer
- Refresh: GitHub Actions → **Refresh IMDb catalogue** → **Run workflow**, or the scheduled weekly run
- The importer stores IMDb IDs and poster URLs from chart metadata; it does not download poster files or video files.
- IMDb charts are a curated subset, **not the entire IMDb database**. Search can continue using the configured metadata service for titles outside the local charts.
- `app/data/expanded-catalog.ts` adds an editorial collection including the MCU, DC screen titles, anime, and popular films and series. Records carry IMDb IDs for exact title matching and poster lookup.
- Posters load on demand through `GET /api/poster`; movie and series detail pages use the same lookup when a local poster URL is missing. Amazon and TMDB poster/cast images are fetched through the same-origin `GET /api/poster/image` proxy, which validates the host, redirect destination, image type, and size before caching the response.
- Homepage franchise shelves use `GET /api/search?franchise=marvel` and `GET /api/search?franchise=dc` to include the full locally catalogued franchise collection.

To run the importer locally (PHP 8+, Composer, cURL):

```powershell
cd catalog-importer
composer install
cd ..
php catalog-importer/import.php
```

The website's playback endpoint prefers an explicit catalog `video_url` or the server-side `STREAMIVIO_RESOLVER_URL`. When those do not provide a player, it offers BingeAPI, Varkai, and VidSrc embed players in that order. Configure and use these providers only for titles Streamivio is authorized to distribute.

## Search

The website's `GET /api/search` endpoint supports `scope=all|movies|tv|anime|documentaries|kids|reality|games`, optional `franchise=marvel|dc`, country/year/age-rating/genre filters, and sorting by best match, rating, newest year, or title. Search is case-, accent-, and punctuation-insensitive and ranks title matches above plot matches; the Python catalog also tolerates small spelling mistakes and searches overview text, genres, alternate titles, keywords, cast, and directors when those fields are present.

For the `all`, `movies`, and `tv` scopes, the website can supplement a short local result set with server-side IMDb title-search results when the Python service is configured through `PYMOVIEDB_SERVICE_URL` or `PYMOVIEDB_API_URL`. Results are merged to avoid duplicate titles, while games remain discovery entries with official-site links rather than video playback. If an external search source fails, the API reports it in `unavailable` and preserves results from sources that still respond.

Example: `/api/search?q=matrx&scope=all&sort=relevance` can find "The Matrix" despite a small typo; `/api/search?q=space&scope=movies&sort=year` orders matching movies by newest year.

## Email sign-in and account creation

Streamivio uses passwordless email verification. Visit `/sign-in`, choose **Create account** or **Sign in**, and request a six-digit code. The message uses the black-and-red Streamivio design from the email reference image. Codes are generated securely on the server, expire after 10 minutes, allow at most five verification attempts, and have a 60-second resend cooldown. Successful verification creates or signs in the account and sets an HTTP-only, same-site session cookie for up to 30 days.

API endpoints:

- `POST /api/auth/request-code` — rate-limited verification-email request.
- `POST /api/auth/verify-code` — validates the one-time code and creates a session.
- `GET /api/auth/me` — checks the current signed-in user.
- `POST /api/auth/signout` — revokes the current session.

### Required account and email configuration

Set the following as **server-side** environment variables in Vercel Project Settings → Environment Variables. Do not put secrets into client-side variables or commit them to GitHub.

- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` — persistent authentication, rate-limit, and payment records.
- `STREAMIVIO_AUTH_SECRET` — a random secret of at least 32 characters. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
- `RESEND_API_KEY` — transactional-email API key.
- `STREAMIVIO_EMAIL_FROM` — sender address on a domain verified in Resend, for example `Streamivio <no-reply@yourdomain.com>`.

The sign-in API returns a clear configuration error until these values exist and the sender domain is verified. The email is an automated transactional security message; the code itself is cryptographically generated, not produced by a language model.

## Subscription payments

The membership page at `/subscribe` requires a verified Streamivio account. It creates an IntaSend hosted checkout for the server-defined plan price and uses the account's verified email address (the browser cannot override it). The current plan prices are KSh 299/2,990 for Plus monthly/yearly and KSh 499/4,990 for Premium monthly/yearly. Payment options depend on what IntaSend has enabled for the account and currency.

Configure these server-side variables:

- `INTASEND_PUBLISHABLE_KEY` and `INTASEND_SECRET_KEY`.
- `INTASEND_WEBHOOK_CHALLENGE` — configure the same challenge in IntaSend's webhook settings.
- `NEXT_PUBLIC_APP_URL` — the public HTTPS origin of the deployed Streamivio site.

Configure IntaSend's collection-event webhook to point to `https://YOUR-DOMAIN/api/billing/webhook`. The server validates the challenge and verifies the invoice with IntaSend before activating a membership. A redirect alone never counts as proof of payment. The hosted-checkout reference is persisted even when IntaSend returns it as `id` rather than `invoice_id`, so the return page can query payment status.

Payment references: [IntaSend hosted checkout documentation](https://developers.intasend.com/guides/collections/checkout/) and [Resend email API](https://resend.com/docs/api-reference/emails/send-email).

## Local Python development

```powershell
cd pymoviedb-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python server.py
```

The local API listens on `http://127.0.0.1:8001` by default. See [the Python API README](pymoviedb-service/README.md) for endpoint details.

## Playback and content rights

Streamivio does not extract protected player URLs or proxy third-party media bytes. Playback prefers an explicit catalog HTTPS URL or the configured server-side resolver, then offers the BingeAPI, Varkai, and VidSrc embed players. Only use these embed providers for titles Streamivio is authorized to distribute.

## Playback integrations

### Authorized resolver

Set `STREAMIVIO_RESOLVER_URL` to a server-side resolver that Streamivio is licensed to use. The application requests `/stream/{imdbId}` and may add `season`, `episode`, and anime `audio=sub|dub` query parameters. The resolver must return JSON with `available: true` and a valid HTTPS `stream_url`, plus an optional `format` (`mp4`, `hls`, or `external`). It must return only content Streamivio is authorized to distribute. The variable is intentionally not public and provider credentials must remain server-side.

The embed fallback order is BingeAPI → Varkai → VidSrc. Varkai requires a TMDB ID for movie/TV titles (anime can also supply a provider anime ID); BingeAPI and VidSrc can use an IMDb or TMDB ID. TV playback requires a season and episode. When the embed fails to load, Streamivio advances to the next provider when the browser reports an iframe error, and the player also includes a manual next-source control because cross-origin player errors are not always observable. An embed URL being available does not confirm that its media will play; the API keeps `playback_verified` false.

### VidSrc-Streamer reference project

Reference: [habitual69/VidSrc-Streamer on GitHub](https://github.com/habitual69/VidSrc-Streamer). Streamivio includes a separate FastAPI + SQLite resolver in the vidsrc-streamer/ folder inspired by the service pattern. It intentionally does not copy third-party URL extraction or IPTV playlist scraping. It only resolves authorized HTTPS video_url values explicitly mapped in Streamivio's own catalog. See [the resolver setup guide](vidsrc-streamer/README.md).

## Account sign-in, verification email and payment gateway

Streamivio includes passwordless email sign-in and sign-up with a six-digit code, styled with the black-and-red design in the reference email. Codes are generated cryptographically, expire after 10 minutes, and are stored as HMAC hashes in Upstash Redis. Resend delivers the transactional message.

The membership checkout uses IntaSend hosted checkout for the payment methods enabled on the merchant account, including M-Pesa and cards when available. Payment status is checked against the provider before membership is activated. The `/api/system/status` endpoint returns secret-free readiness flags.

**Production credentials must be configured before these flows can operate.** Follow [Production Setup: Sign-in Email and Payments](docs/PRODUCTION_SETUP.md) for the exact Vercel, Resend, Upstash and IntaSend settings and sandbox test procedure. Do not commit API keys or tokens.

## Deployment

The root `vercel.json` routes API paths to the Python service and the remaining website paths to the Next.js app. Push commits to the configured production branch and verify the Vercel deployment and `/health` endpoint before relying on production behavior.
