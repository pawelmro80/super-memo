-- Create the storage bucket 'card-assets' (better name for mixed media)
INSERT INTO storage.buckets (id, name, public)
VALUES ('card-assets', 'card-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Policy to allow public access to 'card-assets'
CREATE POLICY "Public Access Assets"
ON storage.objects FOR SELECT
USING ( bucket_id = 'card-assets' );

-- Policy to allow authenticated uploads to 'card-assets'
CREATE POLICY "Authenticated Uploads Assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'card-assets' );

-- Policy to allow authenticated deletes (users can delete their own files)
CREATE POLICY "Authenticated Deletes Assets"
ON storage.objects FOR DELETE
TO authenticated
USING ( bucket_id = 'card-assets' AND auth.uid() = owner );

-- Policy to allow updates (rare for immutable assets, but good for overwrites if needed)
CREATE POLICY "Authenticated Updates Assets"
ON storage.objects FOR UPDATE
TO authenticated
USING ( bucket_id = 'card-assets' AND auth.uid() = owner );
