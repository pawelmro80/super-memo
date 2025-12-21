-- Allow authenticated users to upload files to the 'card-assets' bucket
BEGIN;

-- Policy for inserting (uploading) files
CREATE POLICY "Allow authenticated uploads"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'card-assets' AND
  auth.uid() = owner
);

-- Policy for viewing files (Public bucket usually handles this, but good to have explicit)
CREATE POLICY "Allow public viewing"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'card-assets');

-- Policy for deleting own files
CREATE POLICY "Allow users to delete own files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'card-assets' AND
  auth.uid() = owner
);

COMMIT;
