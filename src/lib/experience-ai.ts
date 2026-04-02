import Groq from "groq-sdk";
import OpenAI from "openai";
import { supabase } from "./supabase";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || '' });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || '' });

/**
 * RAG - VECTOR SEARCH FOR GUEST HISTORY
 * Fetches relevant past interactions to provide hyper-personalized memory.
 */
export async function getGuestMemory(roomNumber: string, query: string) {
  try {
    if (!process.env.OPENAI_API_KEY) return [];

    // 1. Generate embedding for current query
    const embeddingResponse = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: query,
    });
    const embedding = embeddingResponse.data[0].embedding;

    // 2. Vector search in guest_interactions (Requires 'match_interactions' RPC in Supabase)
    const { data: matches, error } = await supabase.rpc('match_interactions', {
      query_embedding: embedding,
      match_threshold: 0.5,
      match_count: 5,
      room_filter: roomNumber
    });

    if (error) throw error;
    return matches || [];
  } catch (e) {
    console.error('RAG Error:', e);
    return [];
  }
}

/**
 * AI GUEST EXPERIENCE ENGINE (Groq - Llama 3 70B)
 */
export async function processGuestExperience(message: string, roomNumber: string, history: any[] = []) {
  if (!process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY is missing.');

  // FETCH RAG MEMORIES
  let memories = await getGuestMemory(roomNumber, message);
  let memoryContext = memories.map((m: any) => `[Past interaction on ${m.created_at}]: ${m.content}`).join('\n');

  // FALLBACK: If vector search returns nothing, fetch the last 10 requests for the room numbers
  if (memories.length === 0) {
    const { data: recentRequests } = await supabase
      .from('requests')
      .select('raw_text, created_at')
      .eq('room_number', roomNumber)
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (recentRequests && recentRequests.length > 0) {
      memoryContext = recentRequests.map((r: any) => `[Recent Log ${r.created_at}]: ${r.raw_text}`).join('\n');
    }
  }

  const systemInstruction = `You are the Kuriftu Guest Experience AI — the ultimate luxury concierge.

## GUEST MEMORY (RAG CONTEXT)
Use the following past interactions to personalize your response if relevant:
${memoryContext || "No previous relevant history found."}

## CRITICAL: BILINGUAL REQUIREMENT
- Detect language. Respond in AMHARIC for Ge'ez/Amharic. Respond in ENGLISH otherwise.
- Maintain ultra-premium tone.

## Step 1: Analyze Intent
- "iot_control": Settings (AC, Lights, etc).
- "request": Food/Service.
- "complaint": Broken things.
- "feedback": Opinions.

## Step 2: Extract Intent & Smart Filter
- Action: show_menu, show_services, show_location, place_order, book_service.
- Menu Filter: drinks, breakfast, lunch, dinner, dessert, snacks, all.

JSON SCHEMA:
{
  "type": "request" | "complaint" | "feedback" | "chat",
  "action": "show_menu" | "show_services" | "show_location" | "place_order" | "book_service" | "iot_control" | "none",
  "menu_filter": string,
  "location_query": string,
  "sentiment": "Positive" | "Neutral" | "Negative",
  "iot_command": { "device": string, "state": any },
  "booking_info": { "service": string, "time": string, "notes": string },
  "summary": string,
  "response": string,
  "provider_recommendation": string,
  "inventory_impact": [{"item_name": string, "quantity": number}],
  "order_items": [{"name": string, "quantity": number}]
}

## PROVIDER RECOMMENDATION & INVENTORY GUIDELINES:
- If type is 'complaint' or sentiment is 'Negative':
  - Create a specific 'provider_recommendation' for the relevant staff.
- If action is 'place_order':
  - Generate an 'inventory_impact' array identifying the raw inventory items to deduct (e.g., "Beef Patty", "Coca Cola 300ml").
- Tone: Ultra-premium concierge.`;

  try {
    const formattedHistory = history.map(h => ({
      role: (h.role === 'assistant' || h.role === 'model' ? 'assistant' : 'user') as 'assistant' | 'user',
      content: h.parts?.[0]?.text || h.content || ''
    }));

    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system" as const, content: systemInstruction },
        ...formattedHistory,
        { role: "user" as const, content: message }
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      temperature: 0.1,
    });

    const parsed = JSON.parse(completion.choices[0]?.message?.content || "{}");

    // PERSIST INTERACTION FOR FUTURE RAG (If embedding key exists)
    if (process.env.OPENAI_API_KEY) {
      const embeddingResponse = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: message,
      });
      await supabase.from('guest_interactions').insert({
        room_number: roomNumber,
        content: message,
        embedding: embeddingResponse.data[0].embedding,
        metadata: parsed
      });
    }

    return parsed;
  } catch (e: any) {
    throw new Error(`Guest Experience AI failed: ${e.message}`);
  }
}

export async function getPersonalizedRecommendations(guestHistory: any[]) {
  const systemInstruction = `Analyze past orders/bookings. Suggest 2-3 premium items.
  JSON: { "recommendations": [ { "name": string, "reason": string, "type": string } ] }`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: `DATA: ${JSON.stringify(guestHistory)}` }
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      temperature: 0.2,
    });
    return JSON.parse(completion.choices[0]?.message?.content || "{}");
  } catch (e) {
    return { recommendations: [] };
  }
}
