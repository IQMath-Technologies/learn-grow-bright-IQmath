# IQmath Technologies

IQmath hosts hackathons and competitions. Organisations create them, people register alone or in teams, submit work round by round and see their results. Platform staff review every listing before it goes public.

The app runs on Render, stores its data in TiDB, keeps files in S3-compatible storage such as Cloudflare R2, and sends email through Brevo.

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

## Scripts

- `npm run local` — start a local database and the site
- `npm run dev` — start only the site, with the database set in `.env`
- `npm run build` — production build for Render
- `npm start` — start the production Node server
- `npm run preview` — preview the production build
- `npm run lint` — run Oxlint
- `npm run typecheck` — check types
- `npm test` — run unit tests
- `npm run test:db` — run the platform tests against the database in the `TIDB_` settings; use one made for tests
- `npm run db:local` — start a local MySQL fallback until TiDB keys are set
- `npm run db:migrate` — apply the TiDB/MySQL schema
