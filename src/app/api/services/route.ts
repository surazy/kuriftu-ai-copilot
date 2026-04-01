import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data: services, error } = await supabase
      .from('services')
      .select('*')
      .eq('available', true)
      .order('category');

    if (error) {
      console.error('Services fetch error:', error);
      throw new Error('Failed to retrieve services.');
    }

    return NextResponse.json({
      success: true,
      data: services,
    });
  } catch (error: any) {
    console.error('Services API Error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve services.', details: error.message },
      { status: 500 }
    );
  }
}
