import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || '' });

/**
 * REVENUE MAXIMIZATION API
 * Analyzes market data, feedback, and occupancy for dynamic pricing and marketing.
 */
export async function GET() {
  try {
    // 1. Fetch live operational data
    const { data: requests } = await supabase.from('requests').select('*').limit(100);
    const { data: bookings } = await supabase.from('bookings').select('*').limit(50);
    const { data: orders } = await supabase.from('orders').select('*').limit(50);

    // 2. AI Strategic Revenue Analysis
    const systemInstruction = `You are the Kuriftu Revenue Optimizer. 

TASKS:
1. DYNAMIC ROOM PRICING: Calculate price multipliers based on total rooms left (e.g. 100 rooms total).
   - <10 rooms left ➡️ +40% Premium
   - <30 rooms left ➡️ +15% Peak
   - Suggest current daily rate adjustments.

2. SERVICE RECOVERY (REWARDS): Scan 'Requests' for Negative sentiment.
   - For every major complaint, suggest a 'Reward' (e.g. Free Massage, 20% Discount) to keep the guest loyal.

3. REVENUE FOCUS: Identify high-yield services based on booking trends.

JSON SCHEMA:
{
  "dynamic_pricing_engine": {
    "current_occupancy": string,
    "room_price_multiplier": string,
    "suggested_room_rate": string
  },
  "service_recovery_rewards": [
    { "room_number": string, "issue": string, "suggested_reward": string, "impact": "High" | "Medium" }
  ],
  "market_segmentation": [ { "segment": string, "strategy": string } ]
}`;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: `DATA (Rooms: 100 Total. Complaints available): ${JSON.stringify({ requests, bookings, orders })}` }
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const strategy = JSON.parse(completion.choices[0]?.message?.content || '{}');

    return NextResponse.json({ success: true, strategy });

  } catch (error: any) {
    console.error('Revenue API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
