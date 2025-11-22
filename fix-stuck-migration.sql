-- Manual fix for stuck migration record
-- Run this directly in Supabase SQL Editor or via psql

DELETE FROM supabase_migrations.schema_migrations
WHERE version = '20251121000000';
