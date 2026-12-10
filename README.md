# Will of the City

## Run locally

Install dependencies with `npm install`, set `OPENROUTER_API_KEY` in `.env`, then run `npm start`. The app is available at `http://localhost:3000`.

## Deploy to Vercel

Import this repository as a Vercel project using the repository root and select the **Other** framework preset. The frontend is served from `public/`; serverless API routes are in `api/`. No build command is required.

Add `OPENROUTER_API_KEY` under the project's Vercel Environment Variables, then deploy or redeploy. The app uses `GET /api/status` and `POST /api/prescript`.
