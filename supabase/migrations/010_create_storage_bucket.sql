-- Create the storage bucket 'card-images' if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('card-images', 'card-images', true)
ON CONFLICT (id) DO NOTHING;

-- Policy to allow public access to 'card-images' (redundant if public=true but good for clarity)
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'card-images' );

-- Policy to allow authenticated uploads to 'card-images'
CREATE POLICY "Authenticated Uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'card-images' );

-- Policy to allow authenticated deletes
CREATE POLICY "Authenticated Deletes"
ON storage.objects FOR DELETE
TO authenticated
USING ( bucket_id = 'card-images' AND auth.uid() = owner );
