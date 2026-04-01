import { NextResponse } from 'next/server';
import { generateAutoInsights } from '@/lib/copilot-ai';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/**
 * AUTOMATED INSIGHTS API
 * Runs on dashboard refresh to provide "Flash Insights" cards.
 */
export async function GET() {
  try {
    // 1. Fetch current Operational State from Supabase
    // We analyze the last 50 requests/orders/bookings for patterns.
    const [{ data: requests }, { data: orders }, { data: bookings }] = await Promise.all([
      supabase.from('requests').select('*').order('created_at', { ascending: false }).limit(30),
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(10),
      supabase.from('bookings').select('*').order('created_at', { ascending: false }).limit(10),
    ]);

    const state = { requests, orders, bookings };

    // 2. Generate 2-3 Bullet Point Insights
    const insights = await generateAutoInsights(state);

    return NextResponse.json({
      success: true,
      insights,
    });

  } catch (error: any) {
    console.error('Insights API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate automatic insights.', details: error.message },
      { status: 500 }
    );
  }
}
