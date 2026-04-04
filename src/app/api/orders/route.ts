import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// GET — Retrieve all orders (for kitchen/manager dashboard)
export async function GET() {
  try {
    const { data: orders, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Orders fetch error:', error);
      throw new Error('Failed to retrieve orders.');
    }

    return NextResponse.json({
      success: true,
      data: orders,
    });
  } catch (error: any) {
    console.error('Orders API Error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve orders.', details: error.message },
      { status: 500 }
    );
  }
}

// POST — Manually place an order (from Expo app directly, bypassing AI)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const roomNumber = body.roomNumber || body.room_number;
    const items = body.items;
    const deliveryType = body.deliveryType || body.delivery_type;
    const specialInstructions = body.specialInstructions || body.notes || body.special_instructions || '';

    if (!roomNumber || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'roomNumber and items array are required.' },
        { status: 400 }
      );
    }

    // Look up prices for each item
    let totalPrice = 0;
    const enrichedItems = [];
    for (const item of items) {
      const { data: menuItem } = await supabase
        .from('menu_items')
        .select('name, price')
        .ilike('name', `%${item.name}%`)
        .single();

      const price = menuItem?.price || 0;
      const subtotal = price * (item.quantity || 1);
      totalPrice += subtotal;
      enrichedItems.push({
        name: menuItem?.name || item.name,
        quantity: item.quantity || 1,
        price,
        subtotal,
      });
    }

    const { data, error } = await supabase
      .from('orders')
      .insert([{
        room_number: roomNumber,
        items: enrichedItems,
        total_price: totalPrice,
        delivery_type: deliveryType || 'room',
        special_instructions: specialInstructions || '',
        status: 'Pending',
      }])
      .select()
      .single();

    if (error) {
      console.error('Order insert error:', error);
      throw new Error('Failed to place order.');
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error: any) {
    console.error('Orders API Error:', error);
    return NextResponse.json(
      { error: 'Failed to place order.', details: error.message },
      { status: 500 }
    );
  }
}
