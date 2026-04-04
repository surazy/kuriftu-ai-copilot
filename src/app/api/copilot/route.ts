import { NextRequest, NextResponse } from 'next/server';
import { analyzeOperations } from '@/lib/copilot-ai';
import { supabase } from '@/lib/supabase';

/**
 * MANAGER COPILOT API
 * Receives manager's question and current state, returns analyst JSON.
 */
export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();

    if (!query) {
      return NextResponse.json({ error: 'Question query is required.' }, { status: 400 });
    }

    // 1. Fetch current Operational State from Supabase
    // We get last 20 requests, orders, and bookings for context.
    const [{ data: requests }, { data: orders }, { data: bookings }] = await Promise.all([
      supabase.from('requests').select('*').order('created_at', { ascending: false }).limit(20),
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(20),
      supabase.from('bookings').select('*').order('created_at', { ascending: false }).limit(20),
    ]);

    const state = { requests: requests || [], orders: orders || [], bookings: bookings || [] };

    // 2. Run AI Analysis
    // 2.1 TIMEOUT PROTECTION: Don't let the AI hang the entire route context.
    const analysisResult = await Promise.race([
      analyzeOperations(query, state),
      new Promise((_, reject) => setTimeout(() => reject(new Error('AI analysis timed out after 20 seconds.')), 20000))
    ]);

    return NextResponse.json({
      success: true,
      analysis: analysisResult,
    });

  } catch (error: any) {
    console.error('Copilot API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate operational analysis.', details: error.message },
      { status: 500 }
    );
  }
}
