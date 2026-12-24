# Fable Box deployment and uploads

Vercel hosts the website and API. MongoDB Atlas stores accounts and catalog records. Blomp stores private posters, original video uploads, and generated HLS playback renditions.

## Vercel configuration

Set four separate project environment variables for Production: `MONGODB_URI`, `MONGODB_DB` (`bingeo`), `BLOMP_ACCESS_KEY_ID`, and `BLOMP_SECRET_ACCESS_KEY`. Importing a file works only if Vercel parses it into separate variables. Redeploy after a change. Keep keys out of Git. Rotate the Blomp keys and MongoDB password previously shared in chat.

## Media worker

Deploy the `worker/Dockerfile` as a continuously running container with the same four environment variables. The worker creates 720p and 480p HLS renditions while retaining the uploaded original for downloads. It marks an upload **Ready** after processing; without the worker, uploads remain **Processing** and cannot be streamed yet.

## Uploading

Sign in at `https://istrem.vercel.app` as an admin. Create a movie or series draft, choose an image, then choose an MP4 for the movie or each episode. The editor saves the draft before uploading. Wait for **Ready**, check playback in a signed-in account, then publish.

The browser sends pieces of at most 4 MiB to the authenticated Vercel API. The API places one 4 MiB temporary piece in the private Blomp bucket, combines it with the next piece into an 8 MiB multipart part, then removes the temporary piece. MongoDB never stores video bytes. The original remains byte-for-byte as uploaded; the worker creates 720p/480p streaming copies. This avoids Blomp browser CORS and keeps uploads available when the admin's laptop is off. A crashed upload may leave multipart bytes until it is cancelled or the next admin upload cleans records older than 24 hours.

Vercel's standard request body limit is 4.5 MB. Uploading a multi-gigabyte video through its API uses many requests and can consume free-tier transfer and function usage. Test a small poster, then a short video, on the deployed site before a full movie. The API does not transcode or write video bytes to local disk.

The player receives a session-bound HLS URL and offers Auto, 720p, and 480p when those renditions are available. Auto adapts to the connection; fixed choices pin playback to the selected rendition. Test playback on intended devices before publishing.
