<div align="center">

<a href="https://github.com/BhaanuG/FableBox">
  <img src="public/fable-box-wordmark.svg" alt="Fable Box logo" width="390" />
</a>

# Fable Box

### A private family library for videos of the moments you share

Bring family functions, celebrations, gatherings, trips, and everyday memories into one place. Sign in, find a video, and return to it later.

<p>
  <a href="#4-architecture"><strong>Architecture</strong></a> &bull;
  <a href="#5-application-flows"><strong>How it works</strong></a> &bull;
  <a href="#7-local-development"><strong>Run locally</strong></a> &bull;
  <a href="#10-api-overview"><strong>API overview</strong></a> &bull;
  <a href="#project-policies-and-contribution-guides"><strong>Project documents</strong></a>
</p>

<p>
  <a href="#3-technology-stack"><img src="https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 22" /></a>
  <a href="#3-technology-stack"><img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19" /></a>
  <a href="#3-technology-stack"><img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" /></a>
  <a href="#3-technology-stack"><img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" /></a>
  <a href="#3-technology-stack"><img src="https://img.shields.io/badge/Database-MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB database" /></a>
  <a href="#3-technology-stack"><img src="https://img.shields.io/badge/Storage-Blomp-394D54?style=for-the-badge" alt="Blomp storage" /></a>
  <a href="#3-technology-stack"><img src="https://img.shields.io/badge/Worker-Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker worker" /></a>
</p>

<p>
  <a href="docs/LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="MIT License" /></a>
  <a href="docs/SECURITY.md"><img src="https://img.shields.io/badge/Security-Policy-2ea44f?style=flat-square" alt="Security policy" /></a>
  <a href="docs/ACCESSIBILITY.md"><img src="https://img.shields.io/badge/Accessibility-Ongoing-blue?style=flat-square" alt="Accessibility work is ongoing" /></a>
</p>

</div>

---

## Executive summary

Fable Box is a sign-in protected family video library. Family members browse published memories and manage a saved list, viewing history, playback progress, and browser-based offline downloads. An administrator maintains entries, uploads recordings and artwork, and manages family accounts.

This repository includes the React web app, shared Node.js API, MongoDB integration, Blomp storage adapter, and optional Docker worker for HLS processing.

### At a glance

| Area | Implementation |
| --- | --- |
| Web client | React single-page app built with Vite |
| API runtime | Node.js, available through Vercel Functions or a standalone server |
| Database | MongoDB |
| Media storage | Blomp S3-compatible object storage |
| Playback processing | FFmpeg/ffprobe worker producing HLS renditions |
| Package manager | pnpm 10.34.3 |

---

## Contents

1. [Project overview](#1-project-overview)
2. [Features](#2-features)
3. [Technology stack](#3-technology-stack)
4. [Architecture](#4-architecture)
5. [Application flows](#5-application-flows)
6. [Repository map](#6-repository-map)
7. [Local development](#7-local-development)
8. [Configuration](#8-configuration)
9. [Background worker](#9-background-worker)
10. [API overview](#10-api-overview)
11. [Deployment notes](#11-deployment-notes)
12. [Troubleshooting](#12-troubleshooting)
13. [Technology glossary](#13-technology-glossary)
14. [Screens and navigation](#14-screens-and-navigation)
15. [Data stored by the app](#15-data-stored-by-the-app)
16. [Security and privacy notes](#16-security-and-privacy-notes)

---

## 1. Project overview

| Item | Details |
| --- | --- |
| Product | Fable Box |
| Purpose | A sign-in protected library for personal and family video recordings |
| Web app | React single-page application built with Vite |
| API | Node.js API shared by local development, a standalone server, and a Vercel Function adapter |
| Database | MongoDB |
| Video and image storage | Blomp, accessed through its S3-compatible endpoint |
| Playback formats | Original uploaded source plus generated HLS playback files when the worker succeeds |
| Background processing | Node.js worker with FFmpeg and ffprobe, packaged in Docker |

The app has separate user and administrator areas. Users can browse published entries and manage their personal list, playback history, progress, and offline downloads. Administrators can manage library entries and upload their media.

There is no public account registration route. An initial administrator account must be provisioned in MongoDB before the first sign-in; administrators can then add family member accounts from the user administration page.

## 2. Features

### Family library

- Sign-in protected access to the library.
- Browse and search published entries.
- View a detail page before opening a video.
- Organize longer collections into seasons and episodes.
- Maintain a personal saved list, viewing history, and playback progress.
- Download videos for offline use in supported browsers.

### Administration and uploads

- Add, edit, publish, schedule, and remove library entries.
- Upload video and poster artwork to Blomp from the browser.
- Resume an interrupted upload by selecting the same file again; browsers that support the File System Access API can retain a local file handle with permission.
- See upload progress, transfer rate, elapsed time, and an estimated remaining time.
- Cancel or discard an incomplete upload and request cleanup of temporary upload data.

### Playback and media processing

- Keep the uploaded source file at its original quality.
- Generate HLS variants in the background for adaptive playback. The current worker generates 480p and, when the source is taller than 480 pixels, 720p.
- Select Auto or an available HLS quality in the player.
- Use HTTP byte ranges for the original-file download path.
- Preserve an existing ready source if a replacement's HLS processing fails.

HLS output is an additional set of files in Blomp. It is not a replacement for the original upload, so storage use can be higher than the source file alone.

## 3. Technology stack

| Layer | Technology | Role in Fable Box |
| --- | --- | --- |
| UI | React 19 and React DOM | Components and client-side interface |
| Language | JavaScript and JSX | Frontend, API, and worker code |
| Build and local server | Vite 8 | Development server and production frontend build |
| Routing | React Router 7 | Client-side routes and protected pages |
| Styling | Tailwind CSS 4 and project CSS | Layout, responsive styling, and player/admin presentation |
| Icons | lucide-react | Interface icons |
| API runtime | Node.js 22 | API and standalone server runtime |
| HTTP API | Node.js built-in HTTP APIs | Request handling in the standalone server and shared API implementation |
| Serverless adapter | Vercel Functions | Entry point that adapts requests to the shared API |
| Database | MongoDB and the official MongoDB Node.js driver | Accounts, sessions, library metadata, upload jobs, and viewing activity |
| Object storage | Blomp S3-compatible API | Original media, artwork, and HLS files |
| Storage client | AWS SDK for JavaScript v3 | S3-compatible Blomp requests and presigned artwork URLs |
| Video | FFmpeg and ffprobe | HLS encoding and source inspection in the worker |
| Worker packaging | Docker and Docker Compose | Isolated, restartable background processing service |
| Formatting | oxfmt | Source formatting |

Dependency versions and scripts are maintained in [`package.json`](package.json) and `pnpm-lock.yaml`. The repository uses pnpm 10.34.3, matching `.mise.toml`.

## 4. Architecture

```mermaid
flowchart LR
    Browser[Family member or administrator]
    Web[React app]
    API[Shared Node.js API]
    DB[(MongoDB)]
    Blomp[(Blomp object storage)]
    Worker[Docker media worker]
    FFmpeg[FFmpeg and ffprobe]

    Browser --> Web
    Web -->|same-origin API requests| API
    API <--> DB
    API <--> |upload, artwork and media requests| Blomp
    Worker <--> DB
    Worker <--> |read original and write HLS| Blomp
    Worker --> FFmpeg
```

### Request and storage boundaries

- MongoDB holds account/session records, library metadata, playback activity, and upload/processing state.
- Blomp holds the uploaded originals, poster images, and generated HLS output.
- The browser uploads media in resumable slices through the API; the API coordinates multipart storage operations and records progress in MongoDB.
- A worker claims queued jobs from MongoDB, reads the uploaded original from Blomp, inspects and converts it, writes HLS files to Blomp, and updates the content record.
- Playback requests use authenticated, short-lived stream grants and the API media routes. The current player does not receive a direct Blomp signed URL for each video segment.
- Poster URLs are signed for catalog display. Their returned expiration is currently ten minutes.

The same API implementation is used in three places:

1. Vite attaches it to `/api` during local development.
2. `api/index.js` exports it through the Vercel Function adapter.
3. `server/index.js` serves the built frontend and routes `/api/*` to it in a standalone Node.js process.

## 5. Application flows

### Sign-in and access

1. The browser sends sign-in details to the API.
2. The API verifies the account password and creates a random session token.
3. MongoDB stores a hash of the token; the browser receives the token in an `HttpOnly`, `SameSite=Strict` cookie, marked `Secure` in Vercel or when the request is HTTPS.
4. Protected API requests check that the session has not expired and was issued for the current credential version before returning library or account data.
5. Administrative routes also check the user's admin role.

Passwords are hashed with asynchronous, concurrency-bounded Node.js `scrypt`. Sign-in attempts are limited by IP and known account; sensitive actions also have attempt limits.

### Resumable upload

1. An administrator chooses a video or image and the browser computes/uses an upload fingerprint.
2. The API creates or finds the matching upload job and multipart upload in Blomp.
3. Video data is sent in 4 MiB browser slices, grouped into 8 MiB storage parts; up to three parts are sent concurrently.
4. Failed network slices can retry. The UI can continue a matching incomplete upload after the same file is selected again.
5. On completion, the API verifies the uploaded object size. Video jobs are queued for the worker; images are attached to the library entry after validation.
6. The worker prepares HLS output and marks the job ready. The source is retained.

The upload UI accepts MP4 video up to 20 GiB and JPEG, PNG, WebP, or AVIF artwork up to 20 MiB. The worker accepts source dimensions up to 4096 by 2160 and duration up to eight hours. Those limits are enforced in the current implementation.

### Playback and offline download

1. The browser requests a short-lived watch ticket for a published, ready entry.
2. The ticket is single-use, bound to the signed-in user/session, and expires after one minute.
3. Redeeming it returns a stream grant. HLS playlists and segments are served by authenticated API media routes; the player uses native HLS support or HLS.js depending on browser support.
4. HLS.js reports available qualities to the player, where the user can choose Auto or an available resolution.
5. Offline downloads request the original through a range-based API route and store the file in browser-managed storage where supported. A partial download can continue from its recorded byte offset.

## 6. Repository map

```text
.figma/make/              Figma Make integration files
api/
  index.js                 Vercel Function adapter
server/
  api.js                   Shared API, authentication, catalog and account routes
  index.js                 Standalone Node.js server for built frontend and API
  media.js                 Upload, stream, download and media cleanup routes
  storage.js               Blomp S3-compatible client and upload limits
worker/
  Dockerfile               Node 22 + FFmpeg worker image
  index.js                 Upload processing and cleanup loop
src/
  app/                     Application entry and route table
  components/
    common/                Brand, loading, and route error UI
    library/               Library cards, overview, rails, and download actions
    navigation/            Header, footer, and mobile navigation
    player/                Video player and playback controls
    sections/              Home page sections
  context/                  Authentication and library/activity state
  layouts/                  Protected route and application layout
  pages/                    User and administrator pages
  utils/                    HLS quality, upload and offline download helpers
public/                     App icon, wordmark, manifest, and service worker
docker-compose.worker.yml   Worker runtime, limits, restart policy and secrets
vercel.json                Vercel rewrites and response security headers
vite.config.js             Vite plugins and local API middleware
```

Reusable library cards, content rails, overview UI, and download actions are grouped in `src/components/library/`. The old folder name described one content type, while this folder serves the whole family library.

## 7. Local development

### Requirements

- Node.js 22 and pnpm 10.34.3 (the versions are declared in `.mise.toml`).
- A MongoDB deployment and database that the API can reach.
- Blomp S3-compatible credentials for real upload, artwork, and playback operations.
- Docker only if running the media worker locally.

### Start the web app and API

```bash
pnpm install --frozen-lockfile
```

Create `.env.local` from `.env.example` and fill it with your own development credentials. Keep this file out of Git.

```bash
   pnpm dev
```

Vite serves the app on port 8443 by default (or the `PORT` environment value) and attaches the API at `/api`.

### Build and run the standalone server

```bash
pnpm build
pnpm start
```

The standalone server listens on port 3000 by default. Set `PORT` to use another port. It serves the `dist/` build and the same API implementation.

### Available scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start Vite and its local API middleware |
| `pnpm build` | Build the frontend into `dist/` |
| `pnpm start` | Serve the production build and API with Node.js |
| `pnpm preview` | Preview the built frontend with Vite |
| `pnpm format` | Format files using oxfmt |

## 8. Configuration

`.env.example` lists the application values:

| Variable | Used by | Description |
| --- | --- | --- |
| `MONGODB_URI` | API and worker | MongoDB connection string |
| `MONGODB_DB` | API and worker | Database name; defaults to `bingeo` in the code |
| `BLOMP_ACCESS_KEY_ID` | API and worker | Blomp access key ID |
| `BLOMP_SECRET_ACCESS_KEY` | API and worker | Blomp secret access key |
| `PORT` | Standalone server and Vite | Optional listening port |

The Blomp endpoint and bucket are currently defined in `server/storage.js`. The worker reads MongoDB and Blomp credentials from Docker secrets under `/run/secrets/` on Linux, with environment variables as a fallback. Do not add real values to `.env.example`, source files, this README, or Git.

## 9. Background worker

The worker is separate from the web process. It polls MongoDB for queued jobs, jobs with expired processing leases, and media cleanup tasks. Processing uses a five-minute lease with a periodic heartbeat so another worker can recover abandoned work.

To run it, create local secret files named `MONGODB_URI`, `BLOMP_ACCESS_KEY_ID`, and `BLOMP_SECRET_ACCESS_KEY` inside `worker-secrets/`, then run:

```bash
docker compose -f docker-compose.worker.yml up -d --build
```

The Compose configuration sets `restart: unless-stopped`, a read-only container filesystem, dropped Linux capabilities, `no-new-privileges`, a process limit, and CPU/memory limits. Temporary processing data is placed in `worker-data/`. These local directories are ignored by Git.

Worker behavior:

- Downloads the original from Blomp to temporary disk for inspection and encoding.
- Uses ffprobe to validate video dimensions and duration.
- Generates four-second HLS segments, a 480p rendition, and a 720p rendition for sources taller than 480 pixels.
- Uploads HLS playlists and segments to Blomp and updates MongoDB only after processing succeeds.
- Retains the source file; a failed conversion keeps an existing ready source available when applicable.
- Cleans up stale uploads and queued media deletions.

For a source at or below 480 pixels high, only the 480p output is produced (it may be an upscale). The worker does not currently generate 1080p or preserve arbitrary source resolutions as HLS variants. The original file remains available for the original download path.

## 10. API overview

All browser-facing endpoints use the `/api` prefix. Most routes require a signed-in session; `/auth` is the sign-in route.

| Route | Purpose |
| --- | --- |
| `POST /api/auth` | Sign in and create a session |
| `GET /api/me` | Read the current signed-in profile |
| `POST /api/logout` | End the current session |
| `PATCH /api/me` | Update display name |
| `PUT /api/me/password` | Change password |
| `PUT /api/me/activity` | Save personal list, history, and playback progress |
| `GET /api/catalog` | Read published and ready library entries |
| `POST /api/watch-tickets` | Request a short-lived playback ticket |
| `POST /api/watch-tickets/:code` | Redeem a ticket for a stream grant |
| `GET /api/downloads/:id` | Read a range of the original video for download |
| `GET /api/admin/content` | List entries for administration |
| `POST /api/admin/content` | Create an entry |
| `PUT /api/admin/content/:id` | Update an entry |
| `DELETE /api/admin/content/:id` | Remove an entry and schedule referenced media cleanup |
| `GET /api/admin/users` | List accounts for administration |
| `POST /api/admin/users` | Add a family member account |
| `/api/admin/users/:id/*` | View, update, reset password, or remove an account |
| `/api/admin/uploads/*` | Create, resume, complete, cancel, and inspect uploads |
| `/api/streams/:grant/*` | Fetch authorized source, HLS playlist, and segment data |

This is a route overview, not a standalone OpenAPI contract. Request validation and exact response shapes are implemented in `server/api.js` and `server/media.js`.

## 11. Deployment notes

The repository currently includes a Vercel Function adapter (`api/index.js`), Vercel rewrite configuration, and a standalone Node.js entry point (`server/index.js`). The worker can run separately in Docker. The standalone server is available for a VM-based deployment, but this README does not claim that an OCI migration or production OCI setup has already been completed.

When deploying, configure the API environment variables in the backend runtime and configure the worker's Docker secrets separately. The frontend and API must use a same-origin `/api` path under the current configuration. The server and Vercel configuration set browser security headers; production traffic should use HTTPS.

Video playback currently passes through API media routes. Moving the API from Vercel to another host can change where this traffic is metered, but it does not by itself create direct browser-to-Blomp playback. Any future change to direct signed video URLs would need matching authorization, expiry, range-request, and HLS playlist handling.

## 12. Troubleshooting

| Symptom | Check |
| --- | --- |
| API reports storage is not configured | Confirm both Blomp key variables are present in the API runtime. For Docker, check the three files in `worker-secrets/`. |
| Database connection fails | Verify `MONGODB_URI`, network allow-list rules, and the database user permissions. |
| Upload pauses or fails | Keep the same original file available and choose it again to resume; confirm the browser still has storage/network access. |
| Upload is complete but video is not ready | Check that the worker container is running and can reach MongoDB and Blomp. Inspect `docker compose -f docker-compose.worker.yml logs -f media-worker`. |
| Video plays at a lower HLS quality | Check the generated playlist and source height. The current worker outputs 480p and conditionally 720p only. |
| Offline download is unavailable | Use a browser that supports the required local storage APIs and check available device storage. |
| Built app returns a missing page | Confirm `pnpm build` completed and that the server is serving the matching `dist/` folder. |

## 13. Technology glossary

- **API**: The server routes the web app calls to sign in, load the library, manage uploads, and access media.
- **HLS**: HTTP Live Streaming, a playlist and segment format that can offer more than one playback resolution.
- **S3-compatible storage**: An object storage interface supported by the AWS SDK; Fable Box points that client at Blomp.
- **Multipart upload**: A storage upload split into pieces so failed pieces can be retried and completed pieces can be resumed.
- **Presigned URL**: A time-limited storage URL. Fable Box currently uses these for catalog artwork; video playback uses its API stream routes.
- **Worker**: A separate process that handles video conversion and cleanup outside the user's page request.
- **MongoDB session**: A server-side record used to validate the session cookie without storing the raw session token in the database.

## 14. Screens and navigation

| Area | What family members can do |
| --- | --- |
| Home | See featured memories and browse the available library |
| Browse | Explore published entries by collection/category |
| Search | Find an entry by its library details |
| Overview | Read an entry's details and choose a video or episode |
| My List | Return to entries saved for later |
| History | Reopen recently watched entries and resume progress |
| Downloads | Manage videos stored for offline viewing on the current browser/device |
| Profile | Update the signed-in display name or password |

The administrator workspace includes content editing, media uploads, publishing controls, and family account management. Routes are defined in `src/app/routes.js`; admin pages require an administrator role on the server as well as in the UI.

## 15. Data stored by the app

MongoDB stores metadata and operational records, not video bytes. The API creates the following collections and indexes:

| Collection | Purpose |
| --- | --- |
| `users` | Account email, display name, password hash, role, saved list, playback history, and progress |
| `sessions` | Hashes of active session tokens and their account IDs |
| `content` | Library entry details, publication state, artwork references, and episode metadata |
| `uploads` | Upload fingerprints, Blomp object keys, multipart state, job status, and HLS output prefix |
| `streams` | Hashed, expiring stream grants bound to a user and session |
| `watchTickets` | Short-lived, single-use playback ticket state |
| `watchCodeHistory` | Previously issued watch-code hashes to prevent code reuse |
| `loginAttempts` | Time-limited counters used for rate limiting |
| `counters` | Monotonic library entry IDs |

The browser stores offline download files in browser-managed local storage, subject to browser support and available device space. Clearing site data or removing a download can remove those local copies. Offline copies are not a backup of the Blomp originals.

## 16. Security and privacy notes

- All library and media routes require a valid signed-in session. Admin API routes additionally require the admin role.
- Session tokens use an `HttpOnly`, `SameSite=Strict` cookie; MongoDB stores only their SHA-256 hashes. Server-side expiry is 24 hours for admin sessions and seven days for user sessions. Legacy sessions missing an expiry must sign in again. MongoDB expires old records via a TTL index.
- Passwords are stored as salted `scrypt` hashes. Password changes and administrative resets revoke previous credential versions, including an in-flight sign-in that used an outdated password.
- Watch tickets are single-use and short-lived. Stream grants are tied to the signed-in user and session and expire.
- Blomp credentials belong only in backend environment variables or Docker secrets. They are not sent to the browser.
- The current storage configuration points to one Blomp bucket and one configured credential pair. It does not automatically switch uploads between multiple Blomp accounts when one fills up.
- The current video delivery path uses the API to authorize and relay source/HLS media requests. It is not direct browser playback from a Blomp signed video URL.
- The repository provides both a Vercel Function adapter and a standalone Node.js server. An OCI deployment is not documented as completed here; the deployment owner must configure HTTPS, firewall rules, process supervision, environment values, and monitoring for the host they use.

### Security verification

Run `node --test server/*.test.js src/utils/*.test.js` and `pnpm build`. To enable the opt-in real MongoDB HTTP integration test, point `FABLE_TEST_MONGODB_URI` to an isolated, disposable local server (for example `mongodb://127.0.0.1:27891`). The test creates and removes a uniquely named synthetic database; it refuses non-loopback connection strings. Do not point it at production storage or databases.

These notes describe controls visible in this repository. They do not replace review of the live hosting, MongoDB, Blomp account settings, or network configuration.

## Project policies and contribution guides

- [Documentation index](docs/README.md)
- [Code of Conduct](docs/CODE_OF_CONDUCT.md)
- [Contributing guide](docs/CONTRIBUTING.md)
- [License](docs/LICENSE)
- [Security policy](docs/SECURITY.md)
- [Accessibility statement](docs/ACCESSIBILITY.md)

---

Fable Box is intended for personal and family recordings. Only upload media you have permission to store and share with the people who can access the library.
