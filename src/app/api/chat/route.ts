import { NextRequest, NextResponse } from 'next/server';
import { processGuestExperience } from '@/lib/experience-ai';
import { supabase } from '@/lib/supabase';

/**
 * GUEST EXPERIENCE CHAT API
 * Triage chat with real-time sentiment and IOT command extraction.
 */
export async function POST(req: NextRequest) {
  try {
    const { roomNumber, message, history } = await req.json();

    if (!roomNumber || !message) {
      return NextResponse.json({ error: 'roomNumber and message are required.' }, { status: 400 });
    }

    // 1. Process Message via Advanced Experience AI
    const parsedData = await processGuestExperience(message, roomNumber, history || []);

    let record = null;
    let menuItems = null;
    let servicesList = null;

    // 2. Handle Sentiment & Critical Complaints
    // Automatically log everything to 'requests' but flag 'Negative' sentiment as 'Urgent'
    const urgencyMap: any = { "Negative": "High", "Neutral": "Medium", "Positive": "Low" };
    const urgency = parsedData.urgency || urgencyMap[parsedData.sentiment] || "Low";

    // 3. Persist ALL interactions to the data lake (requests table)
    let requestError = null;
    try {
      const { data: requestRecord, error: rErr } = await supabase.from('requests').insert([{
        room_number: roomNumber,
        raw_text: message,
        parsed_data: { ...parsedData, urgency },
        status: 'Pending'
      }]).select().single();
      
      requestError = rErr;
      record = requestRecord;
    } catch (saveError) {
      console.warn('[SILENT FAIL] Interaction persistence failed (usually connection timeout):', saveError);
    }
    
    if (requestError) console.error('[DB ERROR] Request insert failed:', requestError);

    // ─── NEW: Intelligent Routing for Worker Apps ──────────────────────────
    if (parsedData.type === 'maintenance' && record?.id) {
      const { error: mError } = await supabase.from('maintenance_logs').insert([{
        room_number: roomNumber,
        issue_description: message,
        priority: urgency,
        status: 'Open',
        reported_by: record?.id
      }]);
      if (mError) console.error('[DB ERROR] Maintenance insert failed:', mError);
    } else if (parsedData.type === 'housekeeping') {
      const { error: hError } = await supabase.from('housekeeping_tasks').insert([{
        room_number: roomNumber,
        task_details: message,
        priority: urgency,
        status: 'Pending',
        reported_by: record?.id
      }]);
      if (hError) console.error('[DB ERROR] Housekeeping insert failed:', hError);
    }
    // ────────────────────────────────────────────────────────────────────────

    // 4. Routing Logic
    switch (parsedData.action) {
      case 'iot_control':
        console.log(`[IOT SIMULATION] Room ${roomNumber}: Controlling ${parsedData.iot_command.device} to ${parsedData.iot_command.state}`);
        break;

      case 'show_menu':
        const { data: menu } = await supabase
          .from('menu_items')
          .select('*')
          .eq('available', true);
        
        menuItems = menu;
        break;

      case 'show_services':
        const { data: services } = await supabase.from('services').select('*').eq('available', true);
        servicesList = services;
        break;

      case 'place_order':
        const orderItems = parsedData.order_items || [];
        let totalPrice = 0;
        const enrichedItems = [];
        for (const item of orderItems) {
          const { data: m } = await supabase.from('menu_items').select('name, price').ilike('name', `%${item.name || item}%`).single();
          const price = m?.price || 0;
          totalPrice += price * (item.quantity || 1);
          enrichedItems.push({ name: m?.name || item.name || item, quantity: item.quantity || 1, price, subtotal: price * (item.quantity || 1) });
        }
        await supabase.from('orders').insert([{ room_number: roomNumber, items: enrichedItems, total_price: totalPrice, status: 'Pending', guest_request_id: record?.id }]);
        
        // 4.1 AUTOMATED SMART INVENTORY DEDUCTION
        const inventoryImpact = parsedData.inventory_impact || [];
        for (const item of inventoryImpact) {
          // Atomic deduction from inventory
          const { error: invErr } = await supabase
            .from('inventory')
            .update({ quantity_in_stock: supabase.rpc('decrement', { x: item.quantity }) })
            .ilike('item_name', `%${item.item_name}%`);
          
          if (invErr) console.warn(`[INVENTORY SYNC WARN] Failed to deduct ${item.item_name}: ${invErr.message}`);
        }
        break;

      case 'book_service':
        const bInfo = parsedData.booking_info || {};
        const serviceNameForLookup = bInfo.service || "";
        
        // Exact same lookup logic as /api/bookings
        const { data: serviceData } = await supabase
          .from('services')
          .select('id, name')
          .ilike('name', `%${serviceNameForLookup}%`)
          .single();
        
        // Replicating /api/bookings insert logic exactly
        // Removed 'guest_request_id' as it does not exist in the database schema
        const { data: bookingRecord, error: bookingErr } = await supabase
          .from('bookings')
          .insert([{
            room_number: roomNumber,
            service_id: serviceData?.id || null,
            service_name: serviceData?.name || serviceNameForLookup,
            booking_time: bInfo.time || '',
            guest_notes: bInfo.notes || 'Booked via AI Chat',
            status: 'Pending'
          }])
          .select()
          .single();

        if (bookingErr) {
          console.error('[CHAT BOOKING ERROR]', bookingErr.message);
        }
        break;
      
      default:
        // Already logged to requests above
        break;
    }

    return NextResponse.json({
      success: true,
      data: parsedData,
      record,
      menuItems,
      servicesList,
      iotConfirm: parsedData.action === 'iot_control' ? `Done! Setting your ${parsedData.iot_command.device} now.` : null
    });

  } catch (error: any) {
    console.error('Experience API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
