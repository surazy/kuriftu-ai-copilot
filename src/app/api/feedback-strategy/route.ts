import { NextResponse } from 'next/server';
import { analyzeCustomerFeedback } from '@/lib/copilot-ai';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/**
 * STRATEGIC IMPROVEMENT API
 * Analyzes recurring guest issues to suggest structural resort improvements.
 */
export async function GET() {
  try {
    // 1. Fetch complaints and negative feedback from last 30 days
    const { data: feedbackData } = await supabase
      .from('requests')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);

    // 2. Perform deep-dive analysis on bottlenecks
    const strategy = await analyzeCustomerFeedback(feedbackData || []);

    return NextResponse.json({
      success: true,
      strategy,
    });

  } catch (error: any) {
    console.error('Feedback Strategic API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate strategic feedback report.' },
      { status: 500 }
    );
  }
}
