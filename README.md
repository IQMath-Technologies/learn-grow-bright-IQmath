# IQmath Technologies

IQmath hosts hackathons and competitions. Organisations create them, people register alone or in teams, submit work round by round and see their results. Platform staff review every listing before it goes public.

The app runs on two Node.js servers, stores its data in TiDB, keeps files in S3-compatible storage such as Cloudflare R2, and sends email through Brevo.

Courses, practice and the other learning sections still run on sample data. All sections remain visible and accessible. The `finishedSections` switches in `frontend/src/lib/site-config.ts` control the "Coming soon" labels for each section. The name, logo and minimum age are set in the same file.

## Development

You need Node.js 22.18 or newer. From the project folder:

```sh
npm install
cp .env.example .env
```

Set `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD` and `ADMIN_SESSION_SECRET` in `.env`. Then start a local database and the site together:

```sh
npm run local
```

The site is at [http://localhost:8080](http://localhost:8080) and the staff login at [http://localhost:8080/admin/login](http://localhost:8080/admin/login). Tables are created on the first visit. The local database is emptied when you stop it with Ctrl+C. Emails are not sent locally: their links appear in the terminal, and the messages are saved in `.local/outbox`.

## Two servers

`npm run local` and `npm run dev` run everything in one place, so daily work does not change. On hosting, the site runs as two servers made from this repository:

- **Frontend server** shows the pages. Visitors only ever see its address. Build with `npm run build:frontend`, start with `npm run start:frontend`. It needs only `BACKEND_URL` (where the backend is) and `BACKEND_KEY`.
- **Backend server** does the logins, data, files and emails. Build with `npm run build`, start with `npm run start:backend`. It needs every other setting from `.env.example`, plus the same `BACKEND_KEY`. `APP_URL` is the public address, the frontend's.

The frontend can also run on Cloudflare Workers, with the backend on Render. That build is `npm run build:cloudflare`.

Setup steps for the person who hosts it are in `HOSTING.md`.

To go back to one server, run `npm run build` and `npm start` with all the settings and without `BACKEND_KEY` and `BACKEND_URL`.

## Scripts

- `npm run local` — start a local database and the site
- `npm run dev` — start only the site, with the database set in `.env`
- `npm run build` — production build for Render
- `npm start` — start the production Node server
- `npm run build:frontend`, `npm run start:frontend`, `npm run start:backend` — see "Two servers"
- `npm run build:cloudflare` — build the frontend for Cloudflare Workers
- `npm run check:two-servers` — start both builds and check that they work as one site; needs the `TIDB_` settings of a test database. Add `-- --cloudflare` to check the Cloudflare build
- `npm run preview` — preview the production build
- `npm run lint` — run Oxlint
- `npm run typecheck` — check types
- `npm test` — run unit tests
- `npm run test:db` — run the platform tests against the database in the `TIDB_` settings; use one made for tests
- `npm run db:local` — start a local MySQL fallback until TiDB keys are set
- `npm run db:migrate` — apply the TiDB/MySQL schema
