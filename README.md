This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Deploy on Debian 12 with Nginx

See [the deployment guide](deploy/debian12/README.md) for `dompetin.kyuzenstudio.com`. It includes production environment values, local PostgreSQL setup, systemd services, an R2 cleanup timer, and an Nginx snippet for the existing HTTPS server block. Run the VPS commands yourself. The app listens on `127.0.0.1:3001` behind Nginx.

## Profile photos with Cloudflare R2

The `/profile` page manages personal details and profile photos. Click or tap the avatar to choose a photo; a valid selection uploads automatically. A pencil overlay appears on hover or keyboard focus and stays visible on touch devices. Photo uploads require a private [Cloudflare R2 bucket](https://developers.cloudflare.com/r2/get-started/) and an R2 API token with Object Read & Write access limited to that bucket.

Set these server-only variables in `.env` locally and in your deployment environment:

```dotenv
R2_ACCOUNT_ID="your-cloudflare-account-id"
R2_ACCESS_KEY_ID="your-r2-access-key-id"
R2_SECRET_ACCESS_KEY="your-r2-secret-access-key"
R2_BUCKET_NAME="your-private-bucket-name"
```

`R2_BUCKET` is also accepted when `R2_BUCKET_NAME` is absent or empty. Restart the app after changing these variables. No public bucket, `r2.dev` URL, public CDN, or browser CORS policy is needed: the server handles uploads and serves photos through the authenticated `/api/profile/photo` endpoint. Keep real credentials out of Git and client-side environment variables.

The app accepts JPEG, PNG and WebP images up to 2 MiB and 16 megapixels. It crops photos to a 256×256 square, strips source metadata and stores WebP. A replacement uploads the new photo, commits the new reference and the previous object's deletion job in one database transaction, then deletes the previous object before returning. Removal and account deletion use the same queue. Failed deletions remain in PostgreSQL with exponential retry delays from one minute to one hour, including after account deletion or server restart. Photo uploads are limited to five attempts per user per minute within one server process.

Without R2 configuration, personal details remain editable and the photo upload controls show an unavailable state. Configure R2 to enable photo changes; the app does not store photo bytes in PostgreSQL or on local disk.

## Reusable file lifecycle

`lib/storage/files.ts` provides `replaceStoredFile`, `removeStoredFile` and `cleanupStoredFiles` for files of any type. Feature services validate bytes, enforce ownership and supply the file prefix, extension and content type. The commit callback receives a Prisma transaction and the generated object key/version; it updates the owning record and returns `{ previousKey, value }`. Keys are unique and immutable. Only return an old key when that file is no longer referenced; shared files need their own reference checks.

Before upload, the helper records cleanup for the new object with a one-hour grace period. A successful commit cancels that job. Failed or interrupted uploads therefore remain eligible for cleanup, including ambiguous upload responses. R2 calls run outside database transactions. Each worker claims a job for one minute, and deletions are idempotent. Cleanup records deliberately have no cascading user foreign key, so account deletion cannot erase unfinished work.

Authenticated app responses automatically process up to 20 due jobs in the background. For deployments with little traffic, schedule this command every minute using the deployment's scheduler:

```bash
bun run storage:cleanup
```

The command processes one batch, prints deletion/failure counts and exits nonzero when deletion fails. Pending jobs survive unavailable R2 or database connections. Upload crashes can leave temporary objects for the one-hour grace period; successful replacements normally leave one stored photo. Existing untracked objects from older versions are not deleted automatically.

Apply `bunx prisma migrate deploy` before running the updated app. Migration `20261127100000_file_deletions` only adds the cleanup table and indexes; existing user and financial rows stay intact. To roll back application code, deploy the previous version and leave this table in place until its queued jobs have drained.

## Getting Started

This app is self-hosted. Settings does not include application-level JSON backup or restore.

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
