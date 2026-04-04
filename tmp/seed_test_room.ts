import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

async function addTestRoom() {
  const roomNumber = "888";
  
  console.log(`🚀 Adding Test Infrastructure for Room ${roomNumber}...`);

  // 1. Add to Requests (Shows up in Manager Dashboard)
  const { error: reqErr } = await supabase.from('requests').insert([
    {
      room_number: roomNumber,
      raw_text: "System initialized. Guest checked in. Testing IOT handshake.",
      status: "Completed",
      parsed_data: { action: "INIT", sentiment: "Neutral", urgency: "Low" }
    },
    {
      room_number: roomNumber,
      raw_text: "The AC is making a strange clicking noise and it's getting hot.",
      status: "Pending",
      parsed_data: { action: "request", sentiment: "Negative", type: "complaint", urgency: "High" }
    }
  ]);

  // 2. Add Past Interaction (For AI Memory/RAG testing)
  // We skip embedding field if it's not set up to allow raw text matching fallback.
  const { error: intErr } = await supabase.from('guest_interactions').insert([
    {
      room_number: roomNumber,
      content: "Guest previously ordered a Medium-Rare Steak and prefers it with no onions.",
      metadata: { preference: "Food", type: "order_context" }
    }
  ]);

  if (reqErr || intErr) {
    console.error("❌ Error seeding room:", reqErr || intErr);
  } else {
    console.log(`✅ Success! Room ${roomNumber} is now active in the system.`);
  }
}

addTestRoom();
