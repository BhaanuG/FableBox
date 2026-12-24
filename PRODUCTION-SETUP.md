# Fable Box deployment and uploads

Vercel hosts the website and API. MongoDB Atlas stores accounts and catalog records. Blomp stores private posters and the original video uploads. Playback streams the uploaded source without transcoding or quality variants.

## Vercel configuration

Set four separate project environment variables for Production: `MONGODB_URI`, `MONGODB_DB` (`bingeo`), `BLOMP_ACCESS_KEY_ID`, and `BLOMP_SECRET_ACCESS_KEY`. Importing a file works only if Vercel parses it into separate variables. Redeploy after a change. Keep keys out of Git. Rotate the Blomp keys and MongoDB password previously shared in chat.

## Media worker

The worker no longer transcodes video. New uploads become **Ready** as soon as the original file is safely stored and linked. Deploy the updated `worker/Dockerfile` if you need deletion-queue processing, old queued-upload recovery, stale-upload cleanup, and one-time removal of legacy `hls/` copies. Stop/replace the previous worker during deployment so it cannot create new variants. Playback and new uploads do not depend on the worker.

## Uploading

Sign in at `https://istrem.vercel.app` as an admin. Create a movie or series draft, choose an image, then choose an MP4 for the movie or each episode. The editor saves the draft before uploading. Wait for **Ready**, check playback in a signed-in account, then publish.

The browser sends pieces of at most 4 MiB to the authenticated Vercel API. The API places one 4 MiB temporary piece in the private Blomp bucket, combines it with the next piece into an 8 MiB multipart part, then removes the temporary piece. MongoDB never stores video bytes. The source object is the only playback quality and remains byte-for-byte as uploaded. This avoids Blomp browser CORS and keeps uploads available when the admin's laptop is off. A crashed upload may leave multipart bytes until it is cancelled or the next admin upload cleans records older than 24 hours.

Vercel's standard request body limit is 4.5 MB. Uploading a multi-gigabyte video through its API uses many requests and can consume free-tier transfer and function usage. Test a small poster, then a short video, on the deployed site before a full movie. The API does not transcode or write video bytes to local disk.

The player receives a session-bound, byte-range URL for the source file. Browser playback still depends on the uploaded file's codecs being supported by that browser; no quality conversion is performed. Test playback on intended devices before publishing.
