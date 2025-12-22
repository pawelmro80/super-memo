// Simple diagnostic script - run directly without imports that need env
// Usage: Get the anon key from browser dev tools localStorage, then run:
// VITE_SUPABASE_URL="https://dqlqldfjizngiqujmabk.supabase.co" VITE_SUPABASE_ANON_KEY="your_key" npx tsx scripts/test-rls-update.ts

console.log('🔍 RLS Update Diagnostic Script');
console.log('Note: This script needs to be run with environment variables:');
console.log('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
console.log('');
console.log('Example:');
console.log('VITE_SUPABASE_URL="https://..." VITE_SUPABASE_ANON_KEY="..." npx tsx scripts/test-rls-update.ts');
console.log('');

if (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_ANON_KEY) {
    console.error('❌ Missing environment variables. Exiting.');
    process.exit(1);
}

import { createClient } from '@supabase/supabase-js';

const TEST_EMAIL = 'test@test.com';
const TEST_PASSWORD = 'testtest';
const TEST_DECK_ID = 'ab40cea1-1f20-4dc3-8044-1626f6391d39';

async function testRLSUpdate() {
    const supabase = createClient(
        process.env.VITE_SUPABASE_URL!,
        process.env.VITE_SUPABASE_ANON_KEY!
    );

    // 1. Sign in
    console.log('1️⃣ Signing in as', TEST_EMAIL);
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: TEST_EMAIL,
        password: TEST_PASSWORD
    });

    if (authError) {
        console.error('❌ Auth failed:', authError.message);
        return;
    }

    console.log('✅ Signed in. User ID:', authData.user?.id, '\n');

    // 2. Check deck
    console.log('2️⃣ Fetching deck', TEST_DECK_ID);
    const { data: deck, error: fetchError } = await supabase
        .from('decks')
        .select('*')
        .eq('id', TEST_DECK_ID)
        .single();

    if (fetchError) {
        console.error('❌ Fetch failed:', fetchError.message);
        return;
    }

    console.log('✅ Deck found:', deck.title);
    console.log('   Owner ID:', deck.owner_id);
    console.log('   User ID:', authData.user?.id);
    console.log('   Match:', deck.owner_id === authData.user?.id);
    console.log('   Settings:', deck.settings, '\n');

    // 3. Try UPDATE
    const newSettings = {
        ...(deck.settings as any),
        frontLang: 'Test-French-' + Date.now(),
        backLang: 'Test-Spanish-' + Date.now()
    };

    console.log('3️⃣ Attempting UPDATE...');
    const { data: updateData, error: updateError } = await supabase
        .from('decks')
        .update({ settings: newSettings })
        .eq('id', TEST_DECK_ID)
        .select();

    console.log('   Error:', updateError?.message || 'null');
    console.log('   Data:', updateData);
    console.log('   Rows:', updateData?.length || 0, '\n');

    // 4. Check profile exists
    console.log('4️⃣ Checking profile...');
    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user?.id)
        .single();

    console.log('   Profile:', profile);
    console.log('   Error:', profileError?.message || 'null');
}

testRLSUpdate().catch(console.error);
