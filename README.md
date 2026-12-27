# IQmath Technologies

IQmath is a learning platform for school students, college students, and working professionals. Learners can study courses, practise skills, join competitions, and use career resources in one place.

The app runs on Render, stores admin and question-bank data in TiDB, sits behind Cloudflare, and sends transactional email through Brevo.

## Development

You need Node.js and npm.

```sh
git clone https://github.com/JagathishwaranCP/learn-grow-bright-IQmath.git
cd learn-grow-bright-IQmath
npm i
copy .env.example .env
npm run db:local
npm run db:migrate
npm run dev
```

Keep `npm run db:local` running in a separate terminal until TiDB Cloud keys are in `.env`. The first Super Admin is created from `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD`.

The local app runs at [http://localhost:8080](http://localhost:8080). Admin login is at [http://localhost:8080/admin/login](http://localhost:8080/admin/login).

## Scripts

- `npm run dev` — start the local server
- `npm run build` — production build for Render
- `npm start` — start the production Node server
- `npm run preview` — preview the production build
- `npm run lint` — run Oxlint
- `npm test` — run tests
- `npm run db:local` — start a local MySQL fallback until TiDB keys are set
- `npm run db:migrate` — apply the TiDB/MySQL schema
