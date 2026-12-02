# Beshooy Zayer portfolio

A Next.js video-editing portfolio with a private `/admin` studio. Portfolio projects, publishing state, ordering, admin accounts, and admin sessions are stored in Neon PostgreSQL. YouTube projects need no storage bucket or YouTube API key.

## Connect Neon

1. Copy `.env.example` to `.env.local`.
2. Put the pooled Neon connection string in `DATABASE_URL`.
3. Set `ADMIN_SETUP_TOKEN` to a long random value. For example, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` and put the result in the local environment file.
4. Run `npm install`, then `npm run db:migrate` to apply every SQL file in `db/migrations/`. Applied migrations are recorded in `schema_migrations`.
5. Run `npm run dev`, then open `http://localhost:3000/admin`.

On the first visit, enter `ADMIN_SETUP_TOKEN` and choose an admin password with at least 12 characters. The password is stored as a salted scrypt hash. Setup is a one-time database operation: once the owner account exists, the setup endpoint returns `409` and cannot be claimed again. Sign in through `/admin` afterward.

## Managing projects

The admin studio supports:

- Adding a project from a YouTube URL.
- Editing titles, descriptions, categories, client names, durations, thumbnails, and display order.
- Publishing and unpublishing projects.
- Featuring one project on the homepage.
- Deleting projects with confirmation.
- Adding a project from an uploaded file when Neon Object Storage is configured.

Supported YouTube links include standard `youtube.com/watch?v=…` URLs, `youtu.be/…` short links, `youtube.com/shorts/…`, `youtube.com/live/…`, and embed URLs. The server extracts and validates the 11-character video ID. If no thumbnail is supplied, the YouTube thumbnail is used automatically. Public pages embed videos through `youtube-nocookie.com`.

The public portfolio reads published projects from Neon on page load. Until the first project is created in the database, the original sample projects are shown as a visual placeholder. Once projects exist, only published database projects are displayed, in display order with the featured project first.

## Optional file uploads

Video files are optional. To enable them, sign in to the Neon CLI, link the project and branch whose connection string is in `DATABASE_URL`, and run `neon deploy`. This provisions the private `portfolio-videos` bucket declared in `neon.ts` and writes its `AWS_*` values to `.env.local`.

Uploaded files are capped at 5 GB and support MP4, WebM, and MOV. They are served through the app's video route only while their project is published. Use a Node.js host whose request-size and execution-time limits support the video sizes you plan to upload.

## Deployment

Set `DATABASE_URL` and `ADMIN_SETUP_TOKEN` in the production environment, then run `npm run db:migrate` against that same database before the first production start. Keep both values server-side; never expose them through `NEXT_PUBLIC_*` variables, client components, or API responses.

The contact area includes a looping, scripted conversation preview; it is a visual example and does not send messages or use an AI service. The message form and WhatsApp contact link remain the real ways to reach the owner.
