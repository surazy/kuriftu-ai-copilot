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

// POST — Manually book a service or Update status
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    // If id is provided, treat it as an UPDATE status request
    if (body.id) {
      if (!body.id || !body.status) {
        return NextResponse.json({ error: 'id and status are required for updates' }, { status: 400 });
      }

      // Check the current status before updating
      const { data: currentBooking, error: fetchError } = await supabase
        .from('bookings')
        .select('status, room_number, service_name')
        .eq('id', body.id)
        .single();
      
      if (fetchError) throw fetchError;

      const { data, error } = await supabase
        .from('bookings')
        .update({ status: body.status })
        .eq('id', body.id)
        .select()
        .single();

      if (error) throw error;

      // TRIGGER AUTOMATIC AI FEEDBACK ASK IF STATUS CHANGED TO Confirmed
      if (currentBooking.status === 'Pending' && body.status === 'Confirmed') {
        try {
          // We call our internal chat API "silently" as a guest trigger
          const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
          await fetch(`${baseUrl}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              roomNumber: currentBooking.room_number,
              message: `[SYSTEM_EVENT]: Booking for ${currentBooking.service_name} has just been Confirmed. Ask the guest how their stay is so far and show the feedback UI.`,
              isSilent: true,
              forceFeedback: true
            })
          });
        } catch (e) {
          console.error("Failed to trigger automatic feedback follow-up:", e);
        }
      }

      return NextResponse.json({ success: true, data });
    }

    const roomNumber = body.roomNumber || body.room_number;
    const serviceName = body.serviceName || body.service_type || body.service;
    const bookingTime = body.bookingTime || body.time || '';
    const guestNotes = body.guestNotes || body.notes || '';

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

// PATCH — Confirm or Update a booking status (Staff Action)
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = body.id;
    const status = body.status;

    if (!id || !status) {
      return NextResponse.json({ error: 'id and status are required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('bookings')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) {
       console.error("PATCH error in Supabase:", error);
       throw error;
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('Booking PATCH Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
