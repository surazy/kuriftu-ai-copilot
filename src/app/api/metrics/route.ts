import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/**
 * DASHBOARD METRICS API
 * Counts open issues, pending orders, and total tasks for the dashboard stats.
 */
export async function GET() {
  try {
    const [
      { count: openIssuesCount },
      { count: pendingOrdersCount },
      { count: pendingBookingsCount }
    ] = await Promise.all([
      // 1. Open Issues (Complaints, Maintenance, Cleaning where status is NOT 'Completed')
      supabase
        .from('requests')
        .select('*', { count: 'exact', head: true })
        .neq('status', 'Completed'),

      // 2. Pending Orders
      supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'Pending'),

      // 3. Pending Bookings
      supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'Pending'),
    ]);

    return NextResponse.json({
      success: true,
      metrics: {
        openIssues: openIssuesCount || 0,
        pendingOrders: pendingOrdersCount || 0,
        pendingBookings: pendingBookingsCount || 0,
        totalActiveTasks: (openIssuesCount || 0) + (pendingOrdersCount || 0) + (pendingBookingsCount || 0),
      }
    });

  } catch (error: any) {
    console.error('Metrics API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch metrics.', details: error.message },
      { status: 500 }
    );
  }
}
