# Production setup

IStrem uses Vercel for the web app and API, MongoDB Atlas for accounts and catalog data, Blomp for private media objects, and one Docker worker for FFmpeg. The worker needs outbound access to Atlas and Blomp. The app does not put movies or posters in Git.

## 1. Rotate existing credentials

Rotate the MongoDB password that was shared in chat before a public deployment. Update the Vercel secret and the worker secret after rotating it. Change the initial admin password from Profile. Do not paste either password into the repository or a support message.

## 2. Configure Vercel

Import the Bingeo GitHub repository as a Vite project. Set the build command to `npm run build` and output directory to `dist`. Copy `.env.example` to a private `.env` file, replace every placeholder, then import that file in Vercel's Environment Variables screen for Production and Preview. Vercel stores these values as project environment variables; it does not read the ignored local `.env` file from GitHub. Redeploy after changing them. The file contains these server-side values:

- `MONGODB_URI`: the Atlas connection string for IStrem.
- `MONGODB_DB`: `bingeo`, the existing database name. This is optional because the API defaults to `bingeo`.
- `BLOMP_ACCESS_KEY_ID`: the Blomp S3 access key.
- `BLOMP_SECRET_ACCESS_KEY`: the Blomp S3 secret key.

Do not prefix these names with `VITE_`. They must stay on the server. The bucket is `ultra-stride-power-at-duck.com`, the endpoint is `https://storage.blomp.com`, and the region is `us-east-1`.

The example file deliberately has no working credentials. Replace the MongoDB password shared in chat with a rotated Atlas password before importing the file. Do not commit or send the filled `.env` file. Importing the file only configures the Vercel app. The FFmpeg worker still needs its own secrets and host.

## 3. Prepare Blomp

Keep the bucket private. The browser uploads directly to Blomp using five-minute signed URLs created by the IStrem API. Set bucket CORS for the exact Vercel production origin and any preview origin you test. Allow `PUT` and the `content-type` header. The app proxies HLS playlists and segments through its authenticated API, so playback does not need bucket CORS. Check Blomp's S3 compatibility and CORS support with a small test upload before uploading a movie.

A working object key does not establish browser upload access. A live check with the current key succeeded for object read, write, delete, and multipart upload, but `PutBucketCors` and browser preflight returned 403. Ask Blomp whether CORS can be enabled for this bucket through its dashboard or support. Until the browser preflight returns an `Access-Control-Allow-Origin` header for the IStrem site, admin file uploads will fail. If Blomp cannot provide bucket CORS, the direct browser upload design needs a separate upload gateway on the worker host.

Suggested CORS rule, with the actual site origin substituted:

```json
[{"AllowedOrigins":["https://your-istrem-domain.example"],"AllowedMethods":["PUT"],"AllowedHeaders":["content-type"],"MaxAgeSeconds":300}]
```

## 4. Start the worker

On an always-on Docker host, create `worker-secrets/` next to `docker-compose.worker.yml`. Put each value in a separate file named `MONGODB_URI`, `BLOMP_ACCESS_KEY_ID`, and `BLOMP_SECRET_ACCESS_KEY`. These files are ignored by Git. Restrict their filesystem permissions to the operator. Create a writable `worker-data/` directory with enough free space for the source and both HLS variants. A 20 GB source can need substantially more temporary disk while transcoding.

Run `docker compose -f docker-compose.worker.yml up -d --build` on that host. Keep one worker replica until processing throughput and lease recovery have been tested. The worker polls MongoDB, processes queued videos, publishes two HLS variants, and removes the source object after a successful publish. The admin dashboard shows upload and processing status.

## Storage use

During processing, Blomp holds the original upload and the new 720p and 480p HLS versions. The worker deletes the original after the new versions are published. The final HLS size depends on the input and encoded bitrates; two versions can exceed the original file size. HLS playlists and segment wrappers also add some overhead. Exact byte-for-byte storage equal to the original is incompatible with retaining two encoded versions. A single rendition would use less space but remove adaptive quality selection. Direct playback of the original would retain its size but require a different secure playback path.

Failed or unfinished multipart uploads can also consume storage until they are aborted. The worker tries to abort uploads older than 24 hours, and the admin upload UI aborts cancelled uploads. If Blomp supports S3 lifecycle rules, configure `AbortIncompleteMultipartUpload` after one day as a second cleanup measure. Check for abandoned `sources/` objects and `hls/` prefixes if usage stays high after processing. Do not delete active upload or playback objects.

## 5. Publish a title

In the admin dashboard, save a movie or series as a draft. Upload a poster. For a movie, upload its video. For a series, add and save episodes, then upload each episode video. Wait for the worker to mark each video ready. Review playback in a signed-in account, then publish the title and choose whether it appears on Home.

An older public video URL must be reuploaded before production use. The one-time watch URL does not make an external media URL private. This project cannot verify Blomp CORS, bucket privacy, Vercel routing, Atlas access rules, or playback on the deployed domain until the services are configured.
