-- ============================================================
-- Enable Realtime for tables that need live updates
-- Run AFTER 001_init.sql
-- ============================================================

-- Enable realtime for videos table (library live updates)
ALTER PUBLICATION supabase_realtime ADD TABLE videos;

-- Enable realtime for rooms table (video change sync)
ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
