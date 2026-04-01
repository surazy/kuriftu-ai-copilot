import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// GET — Retrieve all bookings (for staff/manager dashboard)
export async function GET() {
  try {
    const { data: bookings, error } = await supabase
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Bookings fetch error:', error);
      throw new Error('Failed to retrieve bookings.');
    }

    return NextResponse.json({
      success: true,
      data: bookings,
    });
  } catch (error: any) {
    console.error('Bookings API Error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve bookings.', details: error.message },
      { status: 500 }
    );
  }
}

// POST — Manually book a service (from Expo app directly, bypassing AI)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { roomNumber, serviceName, bookingTime, guestNotes } = body;

    if (!roomNumber || !serviceName) {
      return NextResponse.json(
        { error: 'roomNumber and serviceName are required.' },
        { status: 400 }
      );
    }

    // Look up the service ID
    const { data: serviceData } = await supabase
      .from('services')
      .select('id, name')
      .ilike('name', `%${serviceName}%`)
      .single();

    const { data, error } = await supabase
      .from('bookings')
      .insert([{
        room_number: roomNumber,
        service_id: serviceData?.id || null,
        service_name: serviceData?.name || serviceName,
        booking_time: bookingTime || '',
        guest_notes: guestNotes || '',
        status: 'Pending',
      }])
      .select()
      .single();

    if (error) {
      console.error('Booking insert error:', error);
      throw new Error('Failed to create booking.');
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error: any) {
    console.error('Bookings API Error:', error);
    return NextResponse.json(
      { error: 'Failed to create booking.', details: error.message },
      { status: 500 }
    );
  }
}
