# Publish Cloud SDLC Manager

The frontend (React/Vite) and backend (Express) are deployed separately. The backend stores data in `server/data/db.json`, so persistent disk storage is required if you want data to survive service restarts and redeploys.

## Recommended: Vercel frontend + Render backend

### 1. Push to GitHub
1. Create a GitHub repository.
2. Upload the contents of this project folder (`client` and `server` folders).
3. Do not commit real `.env` files or secrets.

### 2. Deploy the backend on Render
1. Create a **Web Service** and connect your GitHub repository.
2. Root Directory: `server`
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Add environment variables:
   - `NODE_ENV` = `production`
   - `JWT_SECRET` = a long, random secret (at least 32 random characters)
   - `CLIENT_ORIGIN` = your exact Vercel frontend URL (add this after creating the frontend)
6. Add a **Persistent Disk** to the service:
   - Mount path: `/opt/render/project/src/server/data`
   - Choose an appropriate disk size from the options shown by Render.
7. Deploy. Copy the Render URL, such as `https://your-api.onrender.com`.
8. Test `https://your-api.onrender.com/api/health`; it should return JSON with `status: "ok"`.

**Cost note:** Persistent disks may require a paid Render service/plan. Check current pricing before enabling one. Without persistent storage, JSON data may be lost on restart or redeploy.

### 3. Deploy the frontend on Vercel
1. Import the same GitHub repository into Vercel.
2. Root Directory: `client`
3. Framework preset: `Vite`
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Add environment variable:
   - `VITE_API_URL` = your Render backend URL, e.g. `https://your-api.onrender.com` (do not append `/api`)
7. Deploy and copy the Vercel URL.

### 4. Connect and test
1. In Render, set `CLIENT_ORIGIN` to the exact Vercel URL, including `https://` and without a trailing slash. Save/redeploy.
2. In Vercel, confirm `VITE_API_URL` is the exact Render URL. Redeploy if you changed it.
3. Open the Vercel URL and test login, creating/editing/deleting projects and tasks.

## Demo credentials
- Email: `admin@cloudsdlc.demo`
- Password: `CloudSDLC@123`

This is a demo account. Change/remove it and use a unique strong password before sharing publicly.

## Local development
Backend: `cd server && npm install && npm run dev`
Frontend: `cd client && npm install && npm run dev`

If `VITE_API_URL` is not set, the frontend uses `http://localhost:5000`.
