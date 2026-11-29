# CineSync Download Worker

FastAPI service that accepts download jobs, runs `yt-dlp`, and uploads results to Supabase Storage.

## Deploy on Render.com

1. Push this repo to GitHub (the whole `Web-Screening` folder, including `worker/`)
2. Go to [render.com](https://render.com) → **New** → **Web Service**
3. Connect your GitHub repo
4. Set **Root Directory** to `worker`
5. Set **Build Command**: `pip install -r requirements.txt`
6. Set **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
7. Set **Environment Variables** (in Render dashboard → Environment):
   - `SUPABASE_URL` = your Supabase project URL
   - `SUPABASE_SERVICE_KEY` = your Supabase **service role** key (not anon)
   - `WORKER_SECRET` = a random secret string (e.g. generate with `openssl rand -hex 16`)
8. Deploy — copy the service URL (e.g. `https://cinesync-worker.onrender.com`)
9. Add to your Next.js `.env.local`:
   ```
   RENDER_WORKER_URL=https://cinesync-worker.onrender.com
   RENDER_WORKER_SECRET=<same value as WORKER_SECRET>
   ```

## Local Testing

```bash
cd worker
python -m venv .venv
.venv\Scripts\activate        # Windows
# or: source .venv/bin/activate  (Mac/Linux)
pip install -r requirements.txt
cp .env.example .env
# Fill in .env with your real values
uvicorn main:app --reload --port 8000
```

Then test:
```bash
# Health check
curl http://localhost:8000/health

# Submit a job
curl -X POST http://localhost:8000/jobs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_WORKER_SECRET" \
  -d '{"video_url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ","video_id":"test-id","job_id":"test-job"}'
```

## Notes

- Render free tier spins down after 15 min of inactivity. The first download after spin-down may start slowly — the job status polling handles this.
- `/tmp` disk on Render free tier is limited. Avoid downloading very large files (>500 MB) on the free plan.
- For production with large movies, upgrade to Render's Starter plan ($7/mo) for persistent disk and no spin-down.
