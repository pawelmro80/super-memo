ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS app_language text DEFAULT 'en';
