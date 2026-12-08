# Streamivio

Streamivio is a movie, TV, anime, documentary, kids/family and reality-entertainment discovery platform. The website is built with Next.js and the standalone catalog/playback API is Python.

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
| `GET /search?q=matrix&type=movie` | Disabled until a licensed commercial metadata provider is configured |
| `GET /popular?type=movie` | Local editorial catalogue shelf |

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

The response returns a consistent local `title` object for records in Streamivio's editorial catalogue and can enrich matching titles on demand with publicly reachable IMDb suggestion and Cinemeta metadata endpoints. Results are best-effort and may be incomplete or unavailable. This integration is not a commercial metadata licence; verify provider terms and artwork rights before commercial production use. Game records remain discovery listings and are not presented as playable video streams.

## Editorial catalogue

The bundled catalogue contains Streamivio-authored editorial records and manually selected titles. On-demand poster and title metadata lookup uses public IMDb suggestion and Cinemeta endpoints; it is not guaranteed to cover every title and does not establish commercial rights to metadata or artwork. Verify applicable provider terms and rights before commercial use. Add catalogue records only from independently sourced information and artwork Streamivio is permitted to use.

## Search

The website's `GET /api/search` endpoint supports `scope=all|movies|tv|anime|documentaries|kids|reality|games`, optional country/year/age-rating/genre filters, and sorting by best match, rating, newest year, or title. Search is case-, accent-, and punctuation-insensitive and ranks title matches above plot matches; the Python catalog also tolerates small spelling mistakes and searches overview text, genres, alternate titles, keywords, cast, and directors when those fields are present.

Search currently uses the bundled Streamivio editorial catalogue only. IMDb/Cinemeta lookup enriches title detail and poster requests, but is not used as a search index. Games remain discovery entries with official-site links rather than video playback.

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

The membership page requires a verified Streamivio account. Plan prices are KSh 299/2,990 for Plus monthly/yearly and KSh 499/4,990 for Premium monthly/yearly.

The recommended configured path is Hyperswitch sandbox:
- Set `PAYMENT_PROVIDER=hyperswitch` and `HYPERSWITCH_ENV=sandbox`.
- Set `HYPERSWITCH_API_KEY` to a sandbox key beginning `sk_snd_`.
- Set `HYPERSWITCH_WEBHOOK_SECRET`, Upstash Redis credentials and the public HTTPS app URL.
- Configure the Hyperswitch webhook to `https://YOUR-DOMAIN/api/billing/webhook` and confirm signature headers match the webhook configuration.

The code intentionally refuses Hyperswitch production mode. An alternate IntaSend integration exists when `PAYMENT_PROVIDER` is not set to `hyperswitch`; it requires the IntaSend publishable/secret keys and webhook challenge. Payment methods depend on provider onboarding and account configuration. Do not accept real payments until production credentials, webhook verification, refunds, support processes and legal/compliance requirements have been reviewed.

References: [Hyperswitch documentation](https://docs.hyperswitch.io/), [IntaSend hosted checkout](https://developers.intasend.com/guides/collections/checkout/), and [Resend email API](https://resend.com/docs/api-reference/emails/send-email).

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

The website supports BingeAPI as an external iframe player for movie and TV titles. BingeAPI accepts IMDb IDs or numeric TMDB IDs; TV embeds use the show ID plus season and episode numbers. The BingeAPI iframe handles its own source selection, episode browser, subtitles and playback controls. The Streamivio API can resolve IMDb IDs from title metadata when a title record does not already contain one. A player being available does not verify Streamivio's distribution rights or guarantee that a particular title has a working source. Confirm the third-party provider's terms and the rights to every title before publishing or monetising playback.

Streamivio's separate direct-media path returns only HTTPS MP4 or HLS (.m3u8) URLs explicitly configured in the Streamivio catalogue or returned by the owner-controlled `STREAMIVIO_RESOLVER_URL`. A configured URL is not proof of playback: media-host CORS, codecs, access controls and browser support still need testing.

Only publish media that Streamivio owns or has a written licence to distribute in each intended territory. Do not assume that a title's IMDb listing, poster, metadata, public URL, fan upload or GitHub repository grants those rights. Keep contracts, licence scope, territory, term, permitted devices and takedown contacts on file.

## Streamivio Music

The `/music` page searches YouTube using the official YouTube Data API v3 and plays selected videos in YouTube's official privacy-enhanced embedded player.

### Required configuration

Set `YOUTUBE_API_KEY` as a **server-side** Vercel environment variable. Enable **YouTube Data API v3** for the Google Cloud project that owns the key, restrict the key to that API, and redeploy. Do not use a `NEXT_PUBLIC_` variable for the key. Without the key, the route returns a clear JSON configuration error rather than an HTML response or a misleading empty search result.

The search route is `GET /api/music/search?q=...`. It returns embeddable YouTube video IDs, titles, channel names and thumbnails. Playback is handled by `youtube-nocookie.com/embed/{videoId}`; availability, ads, age restrictions, regional restrictions and playback permissions remain controlled by YouTube and each video owner.

Streamivio does not download, extract or convert ordinary YouTube videos into MP3 files. Use YouTube's own offline features where available, or provide downloadable audio only when Streamivio owns the recording or has explicit permission and the file is hosted by an authorised source.

## Manga catalogue and reader integration

The `/api/manga` route uses **MyAnimeList metadata through Jikan** for manga titles, cover images, synopsis, authors, genres, ratings, publication information, chapters and volumes. Search with `/api/manga?q=...`; browse popularity with `/api/manga`. Jikan is a third-party API and is subject to its rate limits and terms.

The separate MangaReader project (`stabldev/mangareader-api`) is a FastAPI scraper with featured, trending, search and manga-detail routes under `/api/v1`. It must be deployed as its own Python service before Streamivio can call it. Configure its HTTPS origin in the server-side `MANGAREADER_API_URL` variable. The upstream project's documented manga-detail response currently contains manga metadata, not chapter-page image URLs; do not present a title as fully readable until a lawful, working chapter/page endpoint is implemented and tested. MAL catalogue metadata and covers do not themselves provide reading rights.

## Games and third-party source projects

The Arcade page includes original Streamivio-built mini-games and discovery entries for external game projects. External builds are not embedded until both the source-code licence and rights to the original game's assets (art, audio, music, characters, names and other files) have been checked. An open-source engine or port does not automatically license a commercial game's assets. Do not redistribute proprietary ROMs, game data, executables or extracted assets without permission.

## Account sign-in, verification email and payment gateway

Streamivio includes passwordless email sign-in and sign-up with a six-digit code. Codes are generated cryptographically, expire after 10 minutes, and are stored as HMAC hashes in Upstash Redis. Resend delivers the transactional message.

Production credentials must be configured and tested before these flows can operate. Payment processing remains sandbox-only when Hyperswitch is selected; do not accept real customer payments until a production integration, merchant onboarding, webhook verification, refunds, customer support and applicable legal/compliance requirements have been completed.


## Streamivio Media Engine — standalone hybrid architecture

The `/media` page reports the standalone provider status. Streamivio does not require Jellyfin.

- **StreamX metadata:** optional self-hosted metadata adapter for discovery and title details. It is disabled until upstream data terms have been reviewed.
- **Authorised playback provider:** connect a provider that Streamivio is licensed to use, or configure direct MP4/HLS assets that Streamivio owns or is authorised to distribute.
- **Storage:** S3-compatible object storage (for example Cloudflare R2) holds originals and HLS renditions.
- **Vercel:** hosts the Next.js site and can call the Streamivio API; it does not run FFmpeg or deliver large video files.

Server-side Vercel variables:
- `STREAMIVIO_API_URL`: Streamivio API HTTPS origin (defaults to `https://streamivio-api.vercel.app`).
- `STREAMIVIO_METADATA_SEARCH_ENABLED`: set to `false` to disable the API's `/open/search` catalogue enrichment. It is enabled by default and uses Wikidata structured metadata (CC0); individual Wikimedia Commons artwork licences still need review.
- `STREAMIVIO_RESOLVER_URL`: optional authorised-media resolver HTTPS origin.

The playback route does not use Hovod. It accepts only manually configured authorised sources. Every direct/resolver entry must carry `distribution_authorized=true`, a valid `rights_status` (`licensed`, `owned`, or `public_domain`) and a non-empty `rights_reference`.

See the API repository's [standalone setup guide](https://github.com/sivanaotieno-tech/streamivio-api/blob/main/MEDIA_ENGINE_SETUP.md).