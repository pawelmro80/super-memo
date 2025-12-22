-- Add audio_url column to cards table
ALTER TABLE cards ADD COLUMN audio_url TEXT;

-- We don't need a separate storage policy update if we reuse the 'card-images' bucket
-- but we might want to ensure the bucket supports audio mime types if there were restrictions.
-- Assuming standard public bucket behavior for now.
