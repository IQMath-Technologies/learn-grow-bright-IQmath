# Hosting on two servers

Both servers are made from this one repository. Any host that runs Node.js 22.18 or newer works. A host for plain files only, such as a static site, can't run the frontend, because it builds the pages on the server.

|              | Frontend server                                   | Backend server                                     |
| ------------ | ------------------------------------------------- | -------------------------------------------------- |
| Job          | Shows the pages                                   | Logins, data, files, emails                        |
| Build        | `npm ci --include=dev && npm run build:frontend`  | `npm ci --include=dev && npm run build`            |
| Start        | `npm run start:frontend`                          | `npm run start:backend`                            |
| Port         | Set `PORT` (3000 if not set)                      | Set `PORT` (3000 if not set)                       |
| Web address  | The public one, such as `https://www.example.com` | None for visitors. Only the frontend must reach it |
| Health check | `/robots.txt`                                     | `/api/health` (also fails when the database does)  |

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
3. A proxy in front of the frontend, such as nginx or Cloudflare, must pass the visitor's address in `X-Forwarded-For` or `CF-Connecting-IP`, replacing any value the visitor sent. Without it, all visitors share one sign-up limit of 20 an hour. It must also allow uploads of 12 MB.
4. Keep both servers in the same region. Every page with data asks the backend.

## Releasing

Release both from the same commit, backend first. If the backend is down, pages that need data and logins stop working.

## Check after setup

1. `https://your-address/api/health` shows `{"status":"ok"}`.
2. Opening the backend's own address shows `Forbidden`.
3. Sign up, log out, log in and upload a banner.
