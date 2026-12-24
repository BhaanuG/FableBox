# Fable Box deployment and uploads

Vercel hosts the website and API. MongoDB Atlas stores accounts and catalog records. Blomp stores private posters, source videos, and HLS playback files. A continuously running media-worker container is required for video processing; it can run on a container host and does not depend on an admin laptop.

## Vercel configuration

Set four separate project environment variables for Production: `MONGODB_URI`, `MONGODB_DB` (`bingeo`), `BLOMP_ACCESS_KEY_ID`, and `BLOMP_SECRET_ACCESS_KEY`. Importing a file works only if Vercel parses it into separate variables. Redeploy after a change. Keep keys out of Git. Rotate the Blomp keys and MongoDB password previously shared in chat.

## Media worker

Deploy the `worker/Dockerfile` as a continuously running container with the same four environment variables. It needs outbound access to MongoDB and Blomp plus writable temporary storage at `/work` for one source file and its HLS output. The worker converts queued uploads to 720p/480p HLS, publishes the variants, and marks the upload **Ready**. Playback uses authenticated HLS segments; the original MP4 is retained for downloads. Existing ready uploads with a retained source are also picked up for conversion. Without this worker, video uploads remain **Processing** and new HLS playback cannot start.

## Uploading

Sign in at `https://istrem.vercel.app` as an admin. Create a movie or series draft, choose an image, then choose an MP4 for the movie or each episode. The editor saves the draft before uploading. Wait for **Ready**, check playback in a signed-in account, then publish.

The browser sends pieces of at most 4 MiB to the authenticated Vercel API. The API places one 4 MiB temporary piece in the private Blomp bucket, combines it with the next piece into an 8 MiB multipart part, then removes the temporary piece. MongoDB never stores video bytes. After upload, the worker creates HLS playback files while retaining the original-quality video for downloads. This avoids Blomp browser CORS and keeps uploads available when the admin's laptop is off. A crashed upload may leave multipart bytes until it is cancelled or the next admin upload cleans records older than 24 hours.

Vercel's standard request body limit is 4.5 MB. Uploading a multi-gigabyte video through its API uses many requests and can consume free-tier transfer and function usage. Test a small poster, then a short video, on the deployed site before a full movie. The API does not transcode or write video bytes to local disk; the worker uses its own temporary container storage.

The player receives a session-bound HLS URL. Keep the worker running so completed uploads are available for playback. Test playback on the intended phones before publishing.
