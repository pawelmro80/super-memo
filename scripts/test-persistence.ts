
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

// MOCK ENV if missing (Local usage)
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'http://localhost:54321';
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRlbW8tcHJvamVjdCIsInJvbGUiOiJzZXJ2aWNlX3JvbGUiLCJpYXQiOjE2MTY1NTg1ODksImV4cCI6MTkzMjMxODU4OX0.MicroServiceRoleKey'; // Use Service Role if testing backend, but Anon for simulating user if possible? 
// Actually for reproduction we need to simulate the USER.
// But we don't have the user's password. 
// We will use the SERVICE ROLE KEY to bypass RLS first to see if DB works at all, 
// then we will try to impersonate or check RLS policies.

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function testPersistence() {
    console.log("🧪 Starting Automated Persistence Test...");

    // 1. Get a test user (or create one)
    // For simplicity, let's grab the first user we find or a specific test user
    const { data: users, error: userError } = await supabase.from('profiles').select('id').limit(1);
    if (userError || !users || users.length === 0) {
        console.error("❌ Could not find any users to test with.", userError);
        return;
    }
    const testUserId = users[0].id; // 58fb8644-779f-408b-8684-db39fc2a04aa match the ID in screenshot URL if possible
    console.log(`👤 Testing with User ID: ${testUserId}`);

    // 2. Create a specific Test Deck
    const testTitle = `QA Test Deck ${Date.now()}`;
    const { data: deck, error: createError } = await supabase.from('decks').insert({
        owner_id: testUserId,
        title: testTitle,
        settings: { frontLang: 'English', backLang: 'French' }
    }).select().single();

    if (createError || !deck) {
        console.error("❌ Failed to create test deck:", createError);
        return;
    }
    console.log(`✅ Created Test Deck: ${deck.id} with settings:`, deck.settings);

    // 3. ATTEMPT UPDATE (The critical step failing for the user)
    console.log("🔄 Attempting to update settings to Polish...");
    const newSettings = { frontLang: 'English', backLang: 'Polish' };

    const { data: updatedDeck, error: updateError } = await supabase
        .from('decks')
        .update({ settings: newSettings })
        .eq('id', deck.id)
        .select()
        .single();

    if (updateError) {
        console.error("❌ Update FAILED with error:", updateError);
        return;
    }

    // 4. VERIFY PERSISTENCE (Re-fetch cleanly)
    console.log("🔍 Verifying persistence by re-fetching...");
    const { data: refetchedDeck, error: fetchError } = await supabase
        .from('decks')
        .select('*')
        .eq('id', deck.id)
        .single();

    if (fetchError) {
        console.error("❌ Failed to refetch deck:", fetchError);
        return;
    }

    const savedBackLang = (refetchedDeck.settings as any)?.backLang;
    if (savedBackLang === 'Polish') {
        console.log("✅ SUCCESS: Settings persisted correctly! (French -> Polish)");
    } else {
        console.error(`❌ FAILURE: Settings reverted! Expected 'Polish', got '${savedBackLang}'`);
        console.error("Full Settings:", refetchedDeck.settings);
    }

    // Cleanup
    await supabase.from('decks').delete().eq('id', deck.id);
    console.log("🧹 Cleanup done.");
}

testPersistence();
