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
