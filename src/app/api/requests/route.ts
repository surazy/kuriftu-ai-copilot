import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data: requests, error } = await supabase
      .from('requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase Select Error:', error);
      throw new Error('Failed to retrieve requests from database.');
    }

    return NextResponse.json({
      success: true,
      data: requests,
    });
  } catch (error: any) {
    console.error('Requests API Error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve requests.', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const roomNumber = body.roomNumber || body.room_number;
    const { type, message, guest_name, priority } = body;

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('requests')
      .insert([{
        room_number: roomNumber || 'WALK-IN',
        type: type || 'request',
        raw_text: message,
        guest_name: guest_name || 'Guest',
        status: 'Pending',
        parsed_data: {
          urgency: priority || (type === 'complaint' || type === 'help' ? 'High' : 'Medium'),
          sentiment: type === 'complaint' ? 'Negative' : 'Neutral'
        }
      }])
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('POST Requests Error:', error);
    return NextResponse.json({ error: 'Failed to submit request' }, { status: 500 });
  }
}
