import { NextRequest, NextResponse } from 'next/server';
import { processGuestMessage } from '@/lib/gemini';
import { supabase } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { roomNumber, message, history } = body;

    if (!roomNumber || !message) {
      return NextResponse.json(
        { error: 'roomNumber and message are required.' },
        { status: 400 }
      );
    }

    // Process the conversation via Gemini 2.0 AI
    const parsedData = await processGuestMessage(message, history || []);

    let record = null;
    let menuItems = null;
    let servicesList = null;

    // Route based on the action determined by AI
    switch (parsedData.action) {
      case 'show_menu': {
        // Fetch menu items from Supabase to send alongside AI response
        const { data, error } = await supabase
          .from('menu_items')
          .select('*')
          .eq('available', true)
          .order('category');
        if (error) console.error('Menu fetch error:', error);
        menuItems = data;
        break;
      }

      case 'place_order': {
        // Parse order items and match prices from the database
        const orderItems = parsedData.order_items || [];
        let totalPrice = 0;

        // Look up each item's price from the menu
        const enrichedItems = [];
        for (const item of orderItems) {
          const { data: menuItem } = await supabase
            .from('menu_items')
            .select('name, price')
            .ilike('name', `%${item.name}%`)
            .single();

          const price = menuItem?.price || 0;
          const subtotal = price * item.quantity;
          totalPrice += subtotal;
          enrichedItems.push({
            name: menuItem?.name || item.name,
            quantity: item.quantity,
            price,
            subtotal,
          });
        }

        // Insert the order into Supabase
        const { data, error } = await supabase
          .from('orders')
          .insert([{
            room_number: roomNumber,
            items: enrichedItems,
            total_price: totalPrice,
            delivery_type: parsedData.delivery_type || 'room',
            special_instructions: parsedData.special_instructions || '',
            status: 'Pending',
          }])
          .select()
          .single();

        if (error) {
          console.error('Order insert error:', error);
          throw new Error('Failed to place order.');
        }
        record = data;
        break;
      }

      case 'show_services': {
        // Fetch available services from Supabase
        const { data, error } = await supabase
          .from('services')
          .select('*')
          .eq('available', true)
          .order('category');
        if (error) console.error('Services fetch error:', error);
        servicesList = data;
        break;
      }

      case 'book_service': {
        // Look up the service to get its ID
        const { data: serviceData } = await supabase
          .from('services')
          .select('id, name')
          .ilike('name', `%${parsedData.service_name}%`)
          .single();

        // Insert booking into Supabase
        const { data, error } = await supabase
          .from('bookings')
          .insert([{
            room_number: roomNumber,
            service_id: serviceData?.id || null,
            service_name: serviceData?.name || parsedData.service_name || '',
            booking_time: parsedData.booking_time || '',
            guest_notes: parsedData.special_instructions || '',
            status: 'Pending',
          }])
          .select()
          .single();

        if (error) {
          console.error('Booking insert error:', error);
          throw new Error('Failed to create booking.');
        }
        record = data;
        break;
      }

      case 'room_service': {
        // Insert into the existing requests table
        const { data, error } = await supabase
          .from('requests')
          .insert([{
            room_number: roomNumber,
            raw_text: message,
            parsed_data: parsedData,
          }])
          .select()
          .single();

        if (error) {
          console.error('Request insert error:', error);
          throw new Error(`Failed to log room service request: ${error.message}`);
        }
        record = data;
        break;
      }

      case 'none':
      default: {
        // For complaints, feedback — still log to requests table
        if (['complaint', 'feedback'].includes(parsedData.type)) {
          const { data, error } = await supabase
            .from('requests')
            .insert([{
              room_number: roomNumber,
              raw_text: message,
              parsed_data: parsedData,
            }])
            .select()
            .single();

          if (error) {
            console.error('Request insert error:', error);
            throw new Error(`Failed to log ${parsedData.type}: ${error.message}`);
          }
          record = data;
        }
        break;
      }
    }

    return NextResponse.json({
      success: true,
      data: parsedData,
      record,
      menuItems,       // Populated when action is 'show_menu'
      servicesList,    // Populated when action is 'show_services'
    });

  } catch (error: any) {
    console.error('Chat API Error:', error);
    return NextResponse.json(
      { error: 'Failed to process chat message.', details: error.message },
      { status: 500 }
    );
  }
}
