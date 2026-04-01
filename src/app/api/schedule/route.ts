import { NextResponse } from 'next/server';
import { optimizeStaffing } from '@/lib/copilot-ai';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Fetch current demand data (Orders, Bookings)
    // We assume staffing reflects immediate and upcoming workload.
    const [{ data: orders }, { data: bookings }] = await Promise.all([
      supabase.from('orders').select('*').eq('status', 'Pending'),
      supabase.from('bookings').select('*').eq('status', 'Pending'),
    ]);

    // 2. Generate optimized staff distribution recommendation
    const strategy = await optimizeStaffing({ orders, bookings });

    return NextResponse.json({
      success: true,
      strategy,
    });

  } catch (error: any) {
    console.error('Scheduling API Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate staffing strategy.' },
      { status: 500 }
    );
  }
}
