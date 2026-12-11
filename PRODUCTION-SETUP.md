# IStrem deployment and uploads

The website and API run on Vercel. MongoDB Atlas stores accounts and catalog records. Blomp stores private posters and video files. A local uploader on the admin's laptop forwards file bytes to Blomp while an upload is in progress. It does not save another video file on the laptop or transcode the video.

## Vercel configuration

Set these four separate project environment variables for Production: `MONGODB_URI`, `MONGODB_DB` (`bingeo`), `BLOMP_ACCESS_KEY_ID`, and `BLOMP_SECRET_ACCESS_KEY`. Importing a file is safe only if Vercel parses it into four separate variables. Redeploy after any change. Keep the keys out of Git and rotate the keys and MongoDB password previously shared in chat.

## Admin upload

Run `node --env-file=.env.local worker/local-upload.js` from the project directory on the laptop with the source file. Leave the terminal open until the admin dashboard reports **Ready**. Sign in at `https://istrem.vercel.app`, create a movie or series draft, and upload its poster and MP4. For a series, add episodes before uploading their videos. The laptop can be turned off after the upload finishes. Do not publish a title until playback has been checked in a signed-in account.

Chrome may ask to allow access to a local service when the website first contacts the uploader. Allow it for this site. The uploader accepts only requests from `https://istrem.vercel.app` with short-lived signed upload grants. The laptop and browser must be on the same machine. Vercel preview domains are not supported by this local uploader.

One completed upload stores one source video object in Blomp. A 2,855,960,584-byte MP4 should consume approximately that many object bytes, with no second quality variant. Multipart parts can temporarily consume extra space until the upload is completed or cancelled. Replacing or deleting a title removes its old objects; if Blomp deletion fails, start the local uploader again to retry cleanup. Review Blomp's reported storage after the upload.

The player receives a four-hour signed Blomp URL. Anyone who obtains that URL can use it until it expires, so avoid sharing it. Playback uses the original MP4 quality. Some mobile browsers do not support AV1. Test the file on the intended phones before publishing; this upload path does not convert it into a compatible format.

The prior Docker FFmpeg worker remains in the repository for older HLS uploads. It is not needed for new single-file uploads.
