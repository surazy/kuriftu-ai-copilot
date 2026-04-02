import { NextRequest, NextResponse } from 'next/server';
import { getPersonalizedRecommendations } from '@/lib/experience-ai';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/**
 * PERSONALIZED RECOMMENDATIONS API
 * Uses AI to analyze past behavior and suggest local favorites.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const roomNumber = searchParams.get('roomNumber');

    if (!roomNumber) return NextResponse.json({ error: 'roomNumber is required.' }, { status: 400 });

    // 1. Fetch Guest's Historical Orders, Bookings, AND Feedback
    const [{ data: pastOrders }, { data: pastBookings }, { data: pastFeedback }] = await Promise.all([
      supabase.from('orders').select('items').eq('room_number', roomNumber).limit(10),
      supabase.from('bookings').select('service_name').eq('room_number', roomNumber).limit(10),
      supabase.from('requests').select('raw_text, parsed_data').eq('room_number', roomNumber).eq('parsed_data->>type', 'feedback').limit(10),
    ]);

    // 2. Format history for AI engine
    let history = [
      ...(pastOrders || []).map((o: any) => o.items).flat(),
      ...(pastBookings || []).map((b: any) => b.service_name),
      ...(pastFeedback || []).map((f: any) => ({ text: f.raw_text, sentiment: f.parsed_data?.sentiment })),
    ];

    // 3. Fallback for New Customers: Fetch "Global Favorites"
    if (history.length === 0) {
      const { data: globalFavs } = await supabase
        .from('requests')
        .select('raw_text, parsed_data')
        .eq('parsed_data->>sentiment', 'Positive')
        .eq('parsed_data->>type', 'feedback')
        .limit(20);
      
      history = [
        { type: "GLOBAL_FAVORITES", details: globalFavs?.map((f: any) => f.raw_text) }
      ];
    }

    // 3. Generate Personalized Recommendations
    const recommendations = await getPersonalizedRecommendations(history || []);

    return NextResponse.json({
      success: true,
      recommendations: recommendations.recommendations,
      roomNumber,
    });

  } catch (error: any) {
    console.error('Recommendations API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
