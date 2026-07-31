# Render backend + Vercel frontend deployment

This repository is configured to deploy the Express API from `server/` to
Render and the Vite/React app from `client/` to Vercel.

## 1. Prerequisites

Create accounts/projects for:

- GitHub (the repository used by Render and Vercel)
- MongoDB Atlas (persistent production database)
- Cloudinary (persistent media uploads)
- Render (backend)
- Vercel (frontend)

Do **not** commit `server/.env`. Environment secrets must be entered in the
hosting dashboards.

## 2. Push this project to GitHub

Run from the repository root in Command Prompt:

```bat
git init
git add .
git commit -m "Prepare Render and Vercel deployment"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

Before `git add`, confirm that `server/.env` is ignored:

```bat
git check-ignore server/.env
```

It should print `server/.env`.

## 3. MongoDB Atlas

1. Create a cluster and database user.
2. In **Network Access**, allow Render to connect. The simplest option is
   `0.0.0.0/0`; use a strong database password.
3. Copy the Node.js connection string and replace its password/database name.
   Example:

   ```text
   mongodb+srv://USER:PASSWORD@cluster.example.mongodb.net/advocate_cms?retryWrites=true&w=majority
   ```

## 4. Deploy the backend on Render

### Blueprint method (recommended)

1. Render Dashboard -> **New** -> **Blueprint**.
2. Connect the GitHub repository. Render reads the root `render.yaml`.
3. Fill the requested environment variables.

### Manual method

Create a **Web Service** with:

- Root Directory: `server`
- Runtime: Node
- Build Command: `npm ci`
- Start Command: `npm start`
- Health Check Path: `/api/health`

Set these required variables in Render:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | A long random secret (32+ characters) |
| `JWT_EXPIRES_IN` | `12h` |
| `CLIENT_URL` | Temporary Vercel URL at first; update after Vercel deploy |
| `ADMIN_EMAIL` | Initial admin email |
| `ADMIN_PASSWORD` | Strong initial admin password |

For persistent uploads, also set all three Cloudinary variables:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

SMTP variables are optional and are only needed for consultation emails.
Do not manually set `PORT`; Render supplies it.

After deployment, verify:

```text
https://YOUR-RENDER-SERVICE.onrender.com/api/health
```

It should return JSON containing `"status":"ok"`.

## 5. Seed the production database once

The seed command creates the first admin, pages, settings, and starter content.
It deletes/recreates seeded collections, so **never run it repeatedly on a live
site that already has content**.

Use Render Shell (if available):

```sh
npm run seed
```

Alternatively, temporarily put the Atlas values in local `server/.env`, run
the command below, and then restore the local values:

```bat
npm run seed --prefix server
```

## 6. Deploy the frontend on Vercel

1. Vercel Dashboard -> **Add New Project** -> import the same GitHub repo.
2. Set **Root Directory** to `client`.
3. Framework preset should be Vite. Use:
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Add this environment variable for Production (and Preview if needed):

   ```text
   VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api
   ```

5. Deploy. `client/vercel.json` makes React Router URLs such as `/admin/login`
   and `/blogs/example` work after browser refresh.

## 7. Connect CORS after Vercel assigns the URL

In Render, set:

```text
CLIENT_URL=https://YOUR-PROJECT.vercel.app
```

Do not add a trailing slash. For a custom domain plus the Vercel domain, use a
comma-separated list:

```text
CLIENT_URL=https://example.com,https://www.example.com,https://YOUR-PROJECT.vercel.app
```

Save the variable and redeploy/restart the Render service.

## 8. Final checks

- Open the public Vercel site and confirm content loads.
- Open `/admin/login` and sign in with the seeded admin credentials.
- Refresh a nested frontend route to verify the SPA rewrite.
- Upload a test image and confirm its URL is from Cloudinary.
- Submit the consultation form and confirm it appears in admin.
- If SMTP is configured, verify the notification email.

Whenever code is pushed to `main`, both platforms can automatically redeploy.