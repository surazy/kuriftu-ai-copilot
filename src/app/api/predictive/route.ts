import { NextResponse } from 'next/server';
import { predictMaintenance } from '@/lib/copilot-ai';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Fetch Maintenance historical data (from requests table where category is Maintenance)
    const { data: maintenanceRequests } = await supabase
      .from('requests')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100); // Analyze the last 100 requests for patterns

    // 2. Identify risk zones and preventative actions
    const predictions = await predictMaintenance(maintenanceRequests || []);

    return NextResponse.json({
      success: true,
      predictions,
    });

  } catch (error: any) {
    console.error('Predictive API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate predictive maintenance report.' },
      { status: 500 }
    );
  }
}
