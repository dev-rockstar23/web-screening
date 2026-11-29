"""
CineSync Download Worker
FastAPI service that runs yt-dlp to download videos,
then uploads them to Supabase Storage.

Deploy on Render.com as a Web Service (Python 3.11).
Environment variables required:
  SUPABASE_URL        - Your Supabase project URL
  SUPABASE_SERVICE_KEY - Supabase service role key (not anon key)
  WORKER_SECRET       - Shared secret with the Next.js frontend
"""

import os
import glob
import shutil
import tempfile
import logging
import threading
from typing import Optional

from fastapi import FastAPI, BackgroundTasks, HTTPException, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from supabase import create_client, Client

import yt_dlp

load_dotenv()

# ── Logging ────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("cinesync-worker")

# ── Supabase config ────────────────────────────────────────────────────────
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")
WORKER_SECRET = os.environ.get("WORKER_SECRET", "")

logger.info(f"SUPABASE_URL set: {bool(SUPABASE_URL)}")
logger.info(f"SUPABASE_SERVICE_KEY set: {bool(SUPABASE_SERVICE_KEY)}")
logger.info(f"SUPABASE_SERVICE_KEY prefix: {SUPABASE_SERVICE_KEY[:20] if SUPABASE_SERVICE_KEY else 'EMPTY'}")
logger.info(f"WORKER_SECRET set: {bool(WORKER_SECRET)}")

# Lazy Supabase client — created on first use to avoid startup crash
_supabase_client: Optional[Client] = None

def get_supabase() -> Client:
    global _supabase_client
    if _supabase_client is None:
        if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
            raise RuntimeError("SUPABASE_URL and SUPABASE_SERVICE_KEY env vars are required")
        _supabase_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    return _supabase_client

# ── FastAPI app ────────────────────────────────────────────────────────────
app = FastAPI(title="CineSync Worker", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── In-memory job lock (prevent duplicate downloads) ───────────────────────
_active_jobs: set = set()
_lock = threading.Lock()


# ── Request / Response models ──────────────────────────────────────────────
class JobRequest(BaseModel):
    video_url: str
    video_id: str
    job_id: str


class JobResponse(BaseModel):
    job_id: str
    status: str


# ── Auth helper ────────────────────────────────────────────────────────────
def verify_secret(authorization: Optional[str]) -> None:
    if not WORKER_SECRET:
        raise HTTPException(status_code=503, detail="Worker secret not configured")
    if authorization != f"Bearer {WORKER_SECRET}":
        raise HTTPException(status_code=401, detail="Unauthorized")


# ── Health check ────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {
        "status": "ok",
        "worker": "cinesync-worker",
        "supabase_url_set": bool(SUPABASE_URL),
        "supabase_key_set": bool(SUPABASE_SERVICE_KEY),
        "supabase_key_prefix": SUPABASE_SERVICE_KEY[:15] if SUPABASE_SERVICE_KEY else "EMPTY",
    }


# ── Create job endpoint ─────────────────────────────────────────────────────
@app.post("/jobs", response_model=JobResponse)
async def create_job(
    req: JobRequest,
    background_tasks: BackgroundTasks,
    authorization: Optional[str] = Header(None),
):
    verify_secret(authorization)

    with _lock:
        if req.job_id in _active_jobs:
            return JobResponse(job_id=req.job_id, status="already_running")
        _active_jobs.add(req.job_id)

    background_tasks.add_task(
        process_download, req.video_url, req.video_id, req.job_id
    )
    return JobResponse(job_id=req.job_id, status="started")


# ── Get job status endpoint ─────────────────────────────────────────────────
@app.get("/jobs/{job_id}")
def get_job(
    job_id: str,
    authorization: Optional[str] = Header(None),
):
    verify_secret(authorization)
    result = (
        get_supabase().table("download_jobs")
        .select("*")
        .eq("id", job_id)
        .single()
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Job not found")
    return result.data


# ── Core download task ──────────────────────────────────────────────────────
def process_download(video_url: str, video_id: str, job_id: str) -> None:
    tmp_dir = tempfile.mkdtemp(prefix="cinesync_")
    logger.info(f"[{job_id}] Starting download: {video_url}")

    try:
        # ── 1. Mark as downloading ───────────────────────────────────────
        _update_job(job_id, status="downloading", progress=5)
        _update_video(video_id, status="downloading")

        # ── 2. yt-dlp download ───────────────────────────────────────────
        info: dict = {}

        def progress_hook(d: dict) -> None:
            if d["status"] == "downloading":
                raw = d.get("_percent_str", "0%").strip().replace("%", "")
                try:
                    pct = min(90, int(float(raw)))
                    _update_job(job_id, progress=pct)
                except (ValueError, TypeError):
                    pass

        ydl_opts = {
            "format": "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
            "outtmpl": os.path.join(tmp_dir, "%(id)s.%(ext)s"),
            "writesubtitles": True,
            "writeautomaticsub": True,
            "subtitleslangs": ["all"],
            "subtitlesformat": "vtt",
            "merge_output_format": "mp4",
            "progress_hooks": [progress_hook],
            "quiet": True,
            "no_warnings": True,
            "noplaylist": True,
            # Avoid geo-blocks where possible
            "geo_bypass": True,
        }

        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(video_url, download=True) or {}

        # ── 3. Find downloaded video file ────────────────────────────────
        video_files = (
            glob.glob(os.path.join(tmp_dir, "*.mp4"))
            + glob.glob(os.path.join(tmp_dir, "*.mkv"))
            + glob.glob(os.path.join(tmp_dir, "*.webm"))
        )
        if not video_files:
            raise RuntimeError("yt-dlp finished but no video file was found")

        video_file = video_files[0]
        logger.info(f"[{job_id}] Downloaded file: {os.path.basename(video_file)}")

        # ── 4. Upload video to Supabase Storage ──────────────────────────
        _update_job(job_id, progress=91)
        storage_path = f"videos/{video_id}/video.mp4"

        with open(video_file, "rb") as f:
            get_supabase().storage.from_("videos").upload(
                storage_path,
                f,
                file_options={"content-type": "video/mp4", "upsert": "true"},
            )
        logger.info(f"[{job_id}] Uploaded video to storage: {storage_path}")

        _update_job(job_id, progress=94)

        # ── 5. Upload subtitle (.vtt) files ──────────────────────────────
        subtitles = []
        vtt_files = glob.glob(os.path.join(tmp_dir, "*.vtt"))

        for vtt_file in vtt_files:
            fname = os.path.basename(vtt_file)
            # Filename pattern: <videoid>.<lang>.vtt  or  <videoid>.vtt
            parts = fname.rsplit(".", 2)
            lang = parts[1] if len(parts) >= 3 else "und"

            # Skip auto-generated duplicates if manual sub present
            if lang.endswith("-orig"):
                continue

            sub_path = f"videos/{video_id}/subs/{lang}.vtt"
            with open(vtt_file, "rb") as f:
                get_supabase().storage.from_("videos").upload(
                    sub_path,
                    f,
                    file_options={"content-type": "text/vtt", "upsert": "true"},
                )
            subtitles.append(
                {
                    "lang": lang,
                    "label": _lang_label(lang),
                    "path": sub_path,
                }
            )

        logger.info(f"[{job_id}] Uploaded {len(subtitles)} subtitle tracks")
        _update_job(job_id, progress=98)

        # ── 6. Update video record as ready ─────────────────────────────
        title = str(info.get("title") or "Untitled Video")
        duration = int(info.get("duration") or 0)
        thumbnail = str(info.get("thumbnail") or "")

        get_supabase().table("videos").update(
            {
                "status": "ready",
                "title": title,
                "storage_path": storage_path,
                "duration": duration,
                "thumbnail_url": thumbnail,
                "subtitles": subtitles,
                "error_msg": None,
            }
        ).eq("id", video_id).execute()

        _update_job(job_id, status="completed", progress=100)
        logger.info(f"[{job_id}] Done — '{title}'")

    except Exception as exc:
        error_msg = str(exc)
        logger.error(f"[{job_id}] FAILED: {error_msg}")
        _update_video(video_id, status="error", error_msg=error_msg)
        _update_job(job_id, status="error", error_msg=error_msg)

    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
        with _lock:
            _active_jobs.discard(job_id)


# ── Helpers ─────────────────────────────────────────────────────────────────
def _update_job(
    job_id: str,
    status: Optional[str] = None,
    progress: Optional[int] = None,
    error_msg: Optional[str] = None,
) -> None:
    payload: dict = {}
    if status is not None:
        payload["status"] = status
    if progress is not None:
        payload["progress"] = progress
    if error_msg is not None:
        payload["error_msg"] = error_msg
    if payload:
        try:
            get_supabase().table("download_jobs").update(payload).eq("id", job_id).execute()
        except Exception as e:
            logger.warning(f"Could not update job {job_id}: {e}")


def _update_video(
    video_id: str,
    status: Optional[str] = None,
    error_msg: Optional[str] = None,
) -> None:
    payload: dict = {}
    if status is not None:
        payload["status"] = status
    if error_msg is not None:
        payload["error_msg"] = error_msg
    if payload:
        try:
            get_supabase().table("videos").update(payload).eq("id", video_id).execute()
        except Exception as e:
            logger.warning(f"Could not update video {video_id}: {e}")


# Map BCP-47 language codes to human-readable labels
_LANG_MAP = {
    "en": "English", "hi": "Hindi", "fr": "French", "de": "German",
    "es": "Spanish", "pt": "Portuguese", "ja": "Japanese", "ko": "Korean",
    "zh": "Chinese", "zh-Hans": "Chinese (Simplified)",
    "zh-Hant": "Chinese (Traditional)", "ar": "Arabic", "ru": "Russian",
    "it": "Italian", "nl": "Dutch", "tr": "Turkish", "pl": "Polish",
    "sv": "Swedish", "und": "Unknown",
}


def _lang_label(lang: str) -> str:
    return _LANG_MAP.get(lang, lang.upper())
