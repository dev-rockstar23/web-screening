-- ============================================================
-- Storage Bucket Setup
-- Run in Supabase SQL Editor OR use the Dashboard UI:
--   Storage → New bucket → Name: "videos" → Public: false
--   File size limit: 5368709120 (5 GB)
--   Allowed MIME types: video/mp4, video/webm, text/vtt
-- ============================================================

-- Create the videos storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'videos',
  'videos',
  false,
  5368709120,
  ARRAY['video/mp4', 'video/webm', 'video/x-matroska', 'text/vtt', 'text/plain', 'application/octet-stream']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "storage_read_authenticated" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'videos');

CREATE POLICY "storage_insert_authenticated" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'videos');

CREATE POLICY "storage_update_authenticated" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'videos');

CREATE POLICY "storage_delete_authenticated" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'videos');

-- Service role bypass (for worker uploads)
CREATE POLICY "storage_service_role_all" ON storage.objects
  FOR ALL TO service_role
  USING (bucket_id = 'videos')
  WITH CHECK (bucket_id = 'videos');
