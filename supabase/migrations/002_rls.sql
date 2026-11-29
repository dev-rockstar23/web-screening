-- ============================================================
-- Row Level Security Policies
-- Run AFTER 001_init.sql
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE download_jobs ENABLE ROW LEVEL SECURITY;

-- ---- USERS ----
CREATE POLICY "users_read_all" ON users
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "users_insert_own" ON users
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

CREATE POLICY "users_update_own" ON users
  FOR UPDATE TO authenticated USING (id = auth.uid());

-- ---- ROOMS ----
CREATE POLICY "rooms_read_all" ON rooms
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "rooms_insert" ON rooms
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "rooms_update_all" ON rooms
  FOR UPDATE TO authenticated USING (true);

-- ---- ROOM MEMBERS ----
CREATE POLICY "room_members_read_all" ON room_members
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "room_members_insert" ON room_members
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "room_members_delete_own" ON room_members
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ---- VIDEOS ----
CREATE POLICY "videos_read_all" ON videos
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "videos_insert" ON videos
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "videos_update_all" ON videos
  FOR UPDATE TO authenticated USING (true);

CREATE POLICY "videos_delete_all" ON videos
  FOR DELETE TO authenticated USING (true);

-- ---- DOWNLOAD JOBS ----
CREATE POLICY "jobs_read_all" ON download_jobs
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "jobs_insert" ON download_jobs
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "jobs_update_all" ON download_jobs
  FOR UPDATE TO authenticated USING (true);
