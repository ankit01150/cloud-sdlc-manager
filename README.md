# Cloud SDLC Manager — Basic MVP

A starter full-stack project for the **Cloud-Based Software Development Lifecycle Management Platform**.

## Included
- Login with JWT authentication
- Demo administrator account
- Dashboard summary cards and project progress
- Create, edit and delete projects
- Create, edit, delete and update task status
- Search and filter tasks by status
- Responsive purple-and-white interface
- Persistent JSON-file storage for an easy local demo

> This is an academic MVP. The JSON file store is intended for local demonstration, not multi-server production deployment. For a production cloud deployment, replace it with MongoDB or another managed database, use HTTPS, configure secrets, add rate limiting, and review authorization policies.

## Requirements
- Node.js 18+ and npm

## Run locally

Open a terminal in the project folder:

```bash
cd server
npm install
npm run dev
```

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Open the Vite URL shown in the terminal (usually http://localhost:5173).

## Demo login
- Email: `admin@cloudsdlc.demo`
- Password: `CloudSDLC@123`

The server creates this account automatically on first start.

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Vercel + Render deployment instructions. Persistent storage is required for the JSON database.

## API
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET/POST /api/projects`
- `PUT/DELETE /api/projects/:id`
- `GET/POST /api/tasks`
- `PUT/DELETE /api/tasks/:id`

The API requires a bearer token for all routes except login and health check.
