# Production setup

Bingeo uses Vercel for the web app and API, MongoDB Atlas for accounts and catalog data, Blomp for private media objects, and one Docker worker for FFmpeg. The worker needs outbound access to Atlas and Blomp. The app does not put movies or posters in Git.

## 1. Rotate existing credentials

Rotate the MongoDB password that was shared in chat before a public deployment. Update the Vercel secret and the worker secret after rotating it. Change the initial admin password from Profile. Do not paste either password into the repository or a support message.

## 2. Configure Vercel

Import the Bingeo GitHub repository as a Vite project. Set the build command to `npm run build` and output directory to `dist`. Add these server-side project secrets for Production and Preview:

- `MONGODB_URI`: the Atlas connection string for Bingeo.
- `BLOMP_ACCESS_KEY_ID`: the Blomp S3 access key.
- `BLOMP_SECRET_ACCESS_KEY`: the Blomp S3 secret key.

Do not prefix these names with `VITE_`. They must stay on the server. The bucket is `ultra-stride-power-at-duck.com`, the endpoint is `https://storage.blomp.com`, and the region is `us-east-1`.

## 3. Prepare Blomp

Keep the bucket private. The browser uploads directly to Blomp using five-minute signed URLs created by the Bingeo API. Set bucket CORS for the exact Vercel production origin and any preview origin you test. Allow `PUT` and the `content-type` header. The app proxies HLS playlists and segments through its authenticated API, so playback does not need bucket CORS. Check Blomp's S3 compatibility and CORS support with a small test upload before uploading a movie.

Suggested CORS rule, with the actual site origin substituted:

```json
[{"AllowedOrigins":["https://your-bingeo-domain.example"],"AllowedMethods":["PUT"],"AllowedHeaders":["content-type"],"MaxAgeSeconds":300}]
```

## 4. Start the worker

On an always-on Docker host, create `worker-secrets/` next to `docker-compose.worker.yml`. Put each value in a separate file named `MONGODB_URI`, `BLOMP_ACCESS_KEY_ID`, and `BLOMP_SECRET_ACCESS_KEY`. These files are ignored by Git. Restrict their filesystem permissions to the operator. Create a writable `worker-data/` directory with enough free space for the source and both HLS variants. A 20 GB source can need substantially more temporary disk while transcoding.

Run `docker compose -f docker-compose.worker.yml up -d --build` on that host. Keep one worker replica until processing throughput and lease recovery have been tested. The worker polls MongoDB, processes queued videos, publishes two HLS variants, and removes the source object after a successful publish. The admin dashboard shows upload and processing status.

## 5. Publish a title

In the admin dashboard, save a movie or series as a draft. Upload a poster. For a movie, upload its video. For a series, add and save episodes, then upload each episode video. Wait for the worker to mark each video ready. Review playback in a signed-in account, then publish the title and choose whether it appears on Home.

An older public video URL must be reuploaded before production use. The one-time watch URL does not make an external media URL private. This project cannot verify Blomp CORS, bucket privacy, Vercel routing, Atlas access rules, or playback on the deployed domain until the services are configured.
