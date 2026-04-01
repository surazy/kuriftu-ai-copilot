import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || '' });

/**
 * COMPLETE TASK & FOLLOW-UP API
 * Triggered by staff when a service/order/maintenance is done.
 * Generates an AI-powered bilingual follow-up question.
 */
export async function POST(req: NextRequest) {
  try {
    const { taskId, type, roomNumber, originalMessage } = await req.json();

    if (!taskId || !type || !roomNumber) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 1. Update Status in Supabase
    const table = type === 'order' ? 'orders' : type === 'booking' ? 'bookings' : 'requests';
    const { error: updateError } = await supabase
      .from(table)
      .update({ status: 'Completed' })
      .eq('id', taskId);

    if (updateError) throw updateError;

    // 2. Generate AI Follow-up "How was it?" in the guest's context
    const systemPrompt = `You are the Kuriftu AI Concierge.
A service (${originalMessage || 'your request'}) was just COMPLETED for the guest in Room ${roomNumber}.
Ask them "How was it?" or "Are you satisfied?" in a warm, luxury tone.
BILINGUAL RULE: If the request was in Amharic (Ethiopic script), respond in Amharic. If English, respond in English.

JSON SCHEMA:
{ "message": string, "type": "follow_up" }`;

    const completion = await groq.chat.completions.create({
      messages: [ { role: "system", content: systemPrompt } ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const aiMessage = JSON.parse(completion.choices[0]?.message?.content || '{}');

    // 3. Log the AI follow-up to the chat history for the guest to see
    // In a real app, this would be pushed via WebSockets/Socket.io
    console.log(`[FOLLOW-UP PUSHED] Room ${roomNumber}: ${aiMessage.message}`);

    return NextResponse.json({
      success: true,
      followUp: aiMessage.message,
      status: 'Completed'
    });

  } catch (error: any) {
    console.error('Complete Task API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
