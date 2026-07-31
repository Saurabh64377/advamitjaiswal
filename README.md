# Advocate CMS Platform

A full-stack website and content management system built for a legal practice.
I built this as a client-facing project for **Advocate Amit Jaiswal**, with a
focus on making the public website feel trustworthy and polished while keeping
day-to-day content updates manageable for a non-technical team.

## What this project does

The project has two connected parts:

- A public legal website with service pages, practice areas, testimonials,
  FAQs, articles, contact details, consultation booking, and responsive layouts.
- A protected admin area where the client can manage pages, content, branding,
  navigation, SEO fields, media, consultations, and site settings without
  editing source code.

The aim was not just to make a brochure site. The content model and reusable
section renderer allow the client to change the structure of a page from the
admin panel while keeping the visual language consistent across the site.

## Highlights

- Responsive React interface designed around a professional legal brand
- Reusable page sections for heroes, practice areas, split content, statistics,
  testimonials, blogs, FAQs, video, maps, rich content, and consultation forms
- Admin authentication using JWT and password hashing with `bcryptjs`
- MongoDB/Mongoose content model for pages, settings, consultations, and content
  collections
- Media upload support with Cloudinary, with local storage available for
  development
- Consultation form with validation, success/error feedback, and optional SMTP
  notifications
- SEO metadata and structured data generated from page/settings content
- Security and production details including Helmet, CORS configuration,
  compression, rate limiting, and environment-based secrets
- Custom loading states, route handling, motion effects, and mobile-friendly
  navigation
- Separate deployment setup for an Express API on Render and a Vite frontend on
  Vercel

## Tech stack

### Frontend

- React 19
- Vite
- React Router
- TanStack React Query
- Tailwind CSS
- Framer Motion
- React Hook Form
- Axios

### Backend

- Node.js 20+
- Express 5
- MongoDB with Mongoose
- JWT authentication and bcryptjs
- Cloudinary and Multer for media handling
- Nodemailer for optional email notifications
- Helmet, CORS, compression, and express-rate-limit

## Project structure

```text
.
├── client/                 # React/Vite frontend and admin UI
│   └── src/
│       ├── admin/          # Protected content-management screens
│       ├── components/     # Layout and reusable page sections
│       ├── pages/          # Public route rendering
│       └── lib/            # API client helpers
├── server/                 # Express API
│   └── src/
│       ├── middleware/     # Authentication and request middleware
│       ├── models/         # Mongoose schemas
│       ├── routes/         # Auth, public, admin, and upload endpoints
│       └── utils/          # SEO and shared server utilities
├── render.yaml             # Render service configuration
├── client/vercel.json      # SPA rewrites for Vercel
└── DEPLOYMENT.md           # Detailed deployment checklist
```

## Run locally

### Requirements

- Node.js 20 or later (the project currently targets Node 20–22)
- MongoDB running locally, or a MongoDB Atlas connection string

### 1. Install dependencies

From the repository root:

```bash
npm install
npm run install:all
```

### 2. Configure environment variables

Copy the examples and update the values for your machine:

```bash
# macOS/Linux
cp server/.env.example server/.env
cp client/.env.example client/.env
```

On Windows PowerShell:

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

At minimum, configure `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`,
`ADMIN_PASSWORD`, and `CLIENT_URL` in `server/.env`. Set `VITE_API_URL` in
`client/.env` if the API is not running at the default local URL.

Never commit either `.env` file. The example files contain placeholders only.

### 3. Seed development data

```bash
npm run seed
```

This creates the initial admin account, settings, pages, and starter content.
The seed script recreates seeded collections, so it should not be run against a
live site after the client has started adding real content.

### 4. Start the application

```bash
npm run dev
```

This starts the API and frontend together. The usual local URLs are:

- Website: `http://localhost:5173`
- Admin: `http://localhost:5173/admin/login`
- API health check: `http://localhost:5000/api/health`

## Production deployment

The intended deployment setup is:

1. Push the repository to GitHub.
2. Deploy `server/` as a Node web service on Render.
3. Use MongoDB Atlas for the production database.
4. Configure Cloudinary for persistent media uploads.
5. Deploy `client/` as a Vite project on Vercel.
6. Set `VITE_API_URL` on Vercel and `CLIENT_URL` on Render.

The complete environment-variable list, Render/Vercel settings, database
setup, seed process, and final checks are documented in
[`DEPLOYMENT.md`](./DEPLOYMENT.md).

## A few implementation decisions

### Content-driven pages

Pages are assembled from ordered sections rather than hard-coded page layouts.
This lets the admin team update content and reorder sections while the frontend
still uses a controlled set of reusable components.

### Public/admin separation

Public routes only return published content. Admin routes require a valid JWT,
and the admin interface is kept separate from the public browsing experience.

### Media handling

Cloudinary is used in production because local server files are not reliable on
ephemeral hosting. Local uploads are useful during development, while the
production setup is designed around persistent Cloudinary URLs.

### Legal-site UX

The interface gives priority to clarity, confidentiality, direct contact, and
low-friction consultation requests. Details such as structured metadata,
responsive behavior, accessible form labels/feedback, and route refresh support
were treated as part of the deliverable rather than afterthoughts.

## GitHub safety checklist

Before the first push:

```bash
git check-ignore server/.env
git status --short --ignored
```

You should see `server/.env` ignored. Commit the `.env.example` files, but do
not commit real database credentials, JWT secrets, Cloudinary keys, SMTP
passwords, or uploaded media.

## Status

This repository represents a complete client project foundation: public site,
admin workflow, API, database models, media handling, content seeding, and
deployment configuration are included. Client-specific copy, imagery, contact
information, and production credentials are intentionally kept configurable.

## Author

Built and maintained as a custom web solution for a legal practice. The
implementation, content workflow, visual system, and deployment setup were
planned around the client's day-to-day needs rather than a one-size-fits-all
template.