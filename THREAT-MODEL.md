# Threat model: Fable Box
<!-- threat-model-format: 1 -->

## System
Fable Box is a React web client with a Node.js API and media worker.
The API uses MongoDB for accounts, sessions, catalog data, and upload records.
Video and poster objects are stored in an S3-compatible object store.
The web client and API are deployed through the repository's hosting configuration.
Deployment exposure and operator controls are not fully described in this repository (assumed public web service).

## Principals
- P1 Unauthenticated visitor: controls request paths, headers, query values, and authentication input. Trusted for: nothing.
- P2 Signed-in user: controls their requests and account activity. Trusted for: their own account and viewing activity only.
- P3 Administrator: controls administrative content and upload requests. Trusted for: catalog and user administration, not arbitrary code or storage access.
- P4 Deployment operator: controls deployment configuration, credentials, and infrastructure. Trusted for: operating the service (assumed).

## Assets
- A1 Account credentials, session tokens, and account records.
- A2 Per-user lists, viewing activity, and access to published media.
- A3 Administrative content, user records, uploaded media, and object-store integrity.
- A4 Availability and integrity of the API, database, and media delivery.

## Wanted
- W1 (assumed) A visitor or user bypasses authentication or authorization to read or change another user's or administrator's data. Where: S1, S2.
- W2 (assumed) A user obtains an administrator capability or uses an object reference to access unpublished or unauthorized media. Where: S1, S2.
- W3 (assumed) Attacker-controlled input reaches a dangerous database, filesystem, object-storage, process, or browser execution sink. Where: S1, S2, S3.
- W4 (assumed) Authentication or session handling permits account takeover, session reuse after revocation, or practical credential attacks. Where: S1.
- W5 (assumed) Upload or media processing allows unauthorized replacement, cross-content access, or resource exhaustion. Where: S2.

## Not wanted

## Validation
- V1 A finding must name the lower-trust principal, accepted input or action, the missing or bypassed control, and the affected asset and concrete result.
- V2 Trace authorization and validation through the API and media handlers; do not infer proxy, database, object-store, or deployment behavior that source does not establish.
- V3 Source-only reviews run no target code. Any runtime validation must use a local isolated fixture and dummy accounts; do not probe deployed services.

## Surfaces
### S1 API, authentication, and account activity
- paths: `server/api.js`, `api/**`
- reached by: P1, P2, P3
- input: HTTP method, path, headers, cookies, query parameters, JSON bodies, and account credentials.
- invariants:
  - I1 State-changing requests require a same-host Origin and reject cross-site Fetch Metadata. Enforced: `server/api.js` `createApi` request handler.
  - I2 Authenticated routes resolve the session token by its SHA-256 hash before using the user. Enforced: `server/api.js` `createApi` request handler.
  - I3 Administrative routes require the resolved user's role to be `admin`. Enforced: `server/api.js` `createApi` request handler.
  - I4 Login attempts are rate-limited by a hash of the request address. Enforced: `server/api.js` `recordAttempt` and `/auth` handler.
- sinks: MongoDB account, session, content, and activity reads and writes; responses containing account or catalog data.

### S2 Media, uploads, and playback authorization
- paths: `server/media.js`
- reached by: P1, P2, P3
- input: media identifiers, upload metadata and bytes, episode coordinates, range headers, and stream tokens.
- invariants:
  - I5 Upload kind, declared size, MIME type, content identifier, and episode are validated before an upload starts. Enforced: `server/media.js` `handleMedia` upload POST handler.
  - I6 Playback stream grants are bound to the authenticated user and session and must be unexpired. Enforced: `server/media.js` `handleMedia` stream handler.
  - I7 Non-admin poster access requires published, released, catalog-ready content. Enforced: `server/media.js` `handleMedia` poster handler.
- sinks: object-store reads, writes, multipart uploads, deletions, and media responses.

### S3 Browser client and local state
- paths: `src/**`, `public/**`
- reached by: P1, P2
- input: API responses, URL state, browser storage, and user-entered form values.
- invariants:
  - I8 Client-side access checks are not authorization controls; sensitive API operations must be enforced by S1 or S2. Enforced: server-side route checks in `server/api.js` and `server/media.js`.
- sinks: rendered DOM, browser storage, navigation, and authenticated API requests.

## Global invariants
- G1 Server-side authentication, authorization, and validation determine access; client-side state does not grant server privileges. Enforced: `server/api.js` `createApi` and `server/media.js` `handleMedia`.
