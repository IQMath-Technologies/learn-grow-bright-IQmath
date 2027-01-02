# Hosting on two servers

Both servers are made from this one repository. There are three ways to host them, with the same code:

- Frontend on Cloudflare Workers, backend on Render: see "Frontend on Cloudflare" below.
- Both on Render: see "On Render".
- Both on any host that runs Node.js 22.18 or newer, with the commands in this table.

A host for plain files only, such as a static site, can't run the frontend, because it builds the pages on the server. On Cloudflare this means **Workers**, not a static upload.

|              | Frontend server                                   | Backend server                                     |
| ------------ | ------------------------------------------------- | -------------------------------------------------- |
| Job          | Shows the pages                                   | Logins, data, files, emails                        |
| Build        | `npm ci --include=dev && npm run build:frontend`  | `npm ci --include=dev && npm run build`            |
| Start        | `npm run start:frontend`                          | `npm run start:backend`                            |
| Port         | Set `PORT` (3000 if not set)                      | Set `PORT` (3000 if not set)                       |
| Web address  | The public one, such as `https://www.example.com` | None for visitors. Only the frontend must reach it |
| Health check | `/robots.txt`                                     | `/api/health` (also fails when the database does)  |

## Frontend on Cloudflare, backend on Render

Set up the backend first. The frontend needs its address.

**1. Backend on Render.** Don't use the blueprint (`render.yaml`): it makes a private service, which Cloudflare can't reach. Make one **Web Service** from this repository by hand:

- Region Singapore, branch `main`, health check path `/api/health`
- Build command `npm ci --include=dev && npm run build`
- Start command `npm run start:backend`
- Settings: everything under "Backend" in "Settings" below. Set `APP_URL` after step 2.

Its `https://....onrender.com` address is public, but it refuses everyone without `BACKEND_KEY`. A free service sleeps after 15 minutes without visitors, so the first visit after that can take about a minute.

**2. Frontend on Cloudflare.** In the Cloudflare dashboard make a **Worker** from this repository:

- Name `iqmath-frontend`, production branch `main`
- Build command `npm run build:cloudflare`
- Deploy command `npx wrangler deploy --config .output-cloudflare/server/wrangler.json`
- Turn off builds for other branches, so that only `main` is put online
- Under the Worker's own Settings, Variables and Secrets (not the build variables), add two values of type **Secret**: `BACKEND_URL`, the backend's `https://....onrender.com` address, and `BACKEND_KEY`, the same value as on the backend. Pages with data fail until both are there.

**3. Join them.** Set `APP_URL` on the backend to the frontend's public address, without a slash at the end: first `https://iqmath-frontend.<your-name>.workers.dev`, later the domain. Restart the backend. Change it again whenever the public address changes, or logins stop working.

**Limit to know.** Cloudflare's free plan allows 10 ms of processor time for each page. In a local test the pages with data needed about 5 to 8 ms, and the first page after a start much more. So the free plan can be used for testing, but some pages may fail with error 1102. Use the paid Workers plan for the launch.

## On Render

**Paid (for the launch).** `render.yaml` sets up both servers: in the Render dashboard choose New, then Blueprint, and pick this repository. It makes a web service `iqmath-frontend` and a private service `iqmath-backend` in Singapore. The private service can't be reached from the internet. `BACKEND_URL` and `BACKEND_KEY` are filled in by Render; the dashboard asks for the rest.

- `APP_URL` is the frontend's address. Before there is a domain, that is its `https://....onrender.com` address. Change it when the domain is connected, then restart the backend.
- Both servers must stay in the same region. A region can't be changed later.

**Free (only for testing).** Private services are not free, so make two free **web services** by hand with the commands above. Set `BACKEND_URL` to the backend's `https://....onrender.com` address and put the same `BACKEND_KEY` on both. The backend then has a public address, but refuses everyone without the key. Free servers sleep after 15 minutes without visitors and take about a minute each to wake, so the first visit can be slow or fail once.

## Settings

**Both servers**

- `NODE_ENV=production`
- `BACKEND_KEY`: one long random value, the same on both. Make it with `openssl rand -base64 32`.

**Frontend only**

- `BACKEND_URL`: where the backend is, such as `http://10.0.0.5:3000` on a private network. Use `https://` if the connection crosses the public internet.

**Backend only**

- `APP_URL`: the public address of the **frontend**. A wrong value blocks every login.
- All other settings in `.env.example`: database, login secrets, first admin, file storage and email.

## Connecting the web address

1. Point the domain at the frontend server only, with HTTPS.
2. Don't give visitors a second address for the backend, such as `api.example.com`. Logins work on one address only. The frontend passes `/api/` and `/_serverFn/` to the backend itself.
3. A proxy in front of the frontend, such as nginx, must pass the visitor's address in `X-Forwarded-For` or `CF-Connecting-IP`, replacing any value the visitor sent. Without it, all visitors share one sign-up limit of 300 an hour. A frontend on Cloudflare Workers gets the address from Cloudflare, so nothing has to be set. It must also allow uploads of 12 MB.
4. Keep both servers in the same region. Every page with data asks the backend.

## Releasing

Release both from the same commit, backend first. If the backend is down, pages that need data and logins stop working.

## Check after setup

1. `https://your-address/api/health` shows `{"status":"ok"}`.
2. Opening the backend's own address shows `Forbidden`.
3. Sign up, log out, log in and upload a banner.
