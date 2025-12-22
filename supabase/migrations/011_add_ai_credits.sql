-- Add AI Credits to Profiles
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS ai_credits INTEGER DEFAULT 50,
ADD COLUMN IF NOT EXISTS is_premium BOOLEAN DEFAULT FALSE;

-- Add a check constraint to ensure credits don't go below zero (optional, but good practice)
-- ALTER TABLE profiles ADD CONSTRAINT ai_credits_check CHECK (ai_credits >= 0);

-- Comment
COMMENT ON COLUMN profiles.ai_credits IS 'Remaining AI credits for the user. 1 credit = 1 validation request, 5 credits = 1 audio generation.';
