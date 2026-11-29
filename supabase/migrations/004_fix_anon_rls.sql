-- ============================================================
-- Fix RLS policies to allow anonymous (anon) users
-- Anonymous sign-ins use the 'anon' role, not 'authenticated'
-- in some Supabase configurations. This grants both roles access.
-- ============================================================

-- Drop existing policies
DROP POLICY IF EXISTS "users_read_all" ON users;
DROP POLICY IF EXISTS "users_insert_own" ON users;
DROP POLICY IF EXISTS "users_update_own" ON users;

DROP POLICY IF EXISTS "rooms_read_all" ON rooms;
DROP POLICY IF EXISTS "rooms_insert" ON rooms;
DROP POLICY IF EXISTS "rooms_update_all" ON rooms;

DROP POLICY IF EXISTS "room_members_read_all" ON room_members;
DROP POLICY IF EXISTS "room_members_insert" ON room_members;
DROP POLICY IF EXISTS "room_members_delete_own" ON room_members;

DROP POLICY IF EXISTS "videos_read_all" ON videos;
DROP POLICY IF EXISTS "videos_insert" ON videos;
DROP POLICY IF EXISTS "videos_update_all" ON videos;
DROP POLICY IF EXISTS "videos_delete_all" ON videos;

DROP POLICY IF EXISTS "jobs_read_all" ON download_jobs;
DROP POLICY IF EXISTS "jobs_insert" ON download_jobs;
DROP POLICY IF EXISTS "jobs_update_all" ON download_jobs;

-- ---- USERS ----
CREATE POLICY "users_read_all" ON users
  FOR SELECT USING (true);

CREATE POLICY "users_insert_own" ON users
  FOR INSERT WITH CHECK (id = auth.uid());

CREATE POLICY "users_update_own" ON users
  FOR UPDATE USING (id = auth.uid());

-- ---- ROOMS ----
CREATE POLICY "rooms_read_all" ON rooms
  FOR SELECT USING (true);

CREATE POLICY "rooms_insert" ON rooms
  FOR INSERT WITH CHECK (true);

CREATE POLICY "rooms_update_all" ON rooms
  FOR UPDATE USING (true);

-- ---- ROOM MEMBERS ----
CREATE POLICY "room_members_read_all" ON room_members
  FOR SELECT USING (true);

CREATE POLICY "room_members_insert" ON room_members
  FOR INSERT WITH CHECK (true);

CREATE POLICY "room_members_delete_own" ON room_members
  FOR DELETE USING (user_id = auth.uid());

-- ---- VIDEOS ----
CREATE POLICY "videos_read_all" ON videos
  FOR SELECT USING (true);

CREATE POLICY "videos_insert" ON videos
  FOR INSERT WITH CHECK (true);

CREATE POLICY "videos_update_all" ON videos
  FOR UPDATE USING (true);

CREATE POLICY "videos_delete_all" ON videos
  FOR DELETE USING (true);

-- ---- DOWNLOAD JOBS ----
CREATE POLICY "jobs_read_all" ON download_jobs
  FOR SELECT USING (true);

CREATE POLICY "jobs_insert" ON download_jobs
  FOR INSERT WITH CHECK (true);

CREATE POLICY "jobs_update_all" ON download_jobs
  FOR UPDATE USING (true);
