import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data: menuItems, error } = await supabase
      .from('menu_items')
      .select('*')
      .eq('available', true)
      .order('category');

    if (error) {
      console.error('Menu fetch error:', error);
      throw new Error('Failed to retrieve menu items.');
    }

    return NextResponse.json({
      success: true,
      data: menuItems,
    });
  } catch (error: any) {
    console.error('Menu API Error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve menu.', details: error.message },
      { status: 500 }
    );
  }
}
