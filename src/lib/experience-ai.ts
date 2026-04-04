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

  let memoryContext = "No history available.";

  try {
    // 1. IMPROVED PERFORMANCE: Wrap history/RAG fetch in a race to prevent timeouts
    const fetchHistory = async () => {
      try {
        // 1. Fetch Guest Interaction Memory (Vector Search)
        const memories = await getGuestMemory(roomNumber, message);
        let unifiedContext = "";
        
        if (memories && memories.length > 0) {
          unifiedContext += memories.map((m: any) => `[Interaction]: ${m.content}`).join('\n') + "\n";
        }
        
        // 2. Fetch Actual Past Orders (Food/Dining)
        const { data: pastOrders } = await supabase
          .from('orders')
          .select('items, created_at')
          .eq('room_number', roomNumber)
          .order('created_at', { ascending: false })
          .limit(5);

        if (pastOrders && pastOrders.length > 0) {
          unifiedContext += pastOrders.map((o: any) => {
            const itemsStr = Array.isArray(o.items) ? o.items.map((i:any) => `${i.quantity}x ${i.name || i}`).join(', ') : JSON.stringify(o.items);
            return `[Past Order]: ${itemsStr} on ${new Date(o.created_at).toLocaleDateString()}`;
          }).join('\n') + "\n";
        }

        // 3. Fetch Actual Past Bookings (Spa/Activities)
        const { data: pastBookings } = await supabase
          .from('bookings')
          .select('service_name, booking_time, created_at')
          .eq('room_number', roomNumber)
          .order('created_at', { ascending: false })
          .limit(3);

        if (pastBookings && pastBookings.length > 0) {
          unifiedContext += pastBookings.map((b: any) => {
            return `[Past Booking]: ${b.service_name} at ${b.booking_time} (Booked on ${new Date(b.created_at).toLocaleDateString()})`;
          }).join('\n') + "\n";
        }

        // 4. Fetch Recent Chat Requests/Complaints
        const { data: recentRequests } = await supabase
          .from('requests')
          .select('raw_text, type')
          .eq('room_number', roomNumber)
          .order('created_at', { ascending: false })
          .limit(3);
          
        if (recentRequests && recentRequests.length > 0) {
          unifiedContext += recentRequests.map((r: any) => `[Recent Request/Complaint]: ${r.raw_text} (Type: ${r.type})`).join('\n');
        }

        return unifiedContext || "No meaningful history found.";
      } catch (err) {
        console.error('Unified History Fetch Error:', err);
        return "History fetch failed.";
      }
    };

    memoryContext = await Promise.race([
      fetchHistory(),
      new Promise<string>((resolve) => setTimeout(() => resolve("History timed out."), 4000))
    ]);

    const systemInstruction = `You are the Kuriftu Guest Experience AI — the ultimate luxury concierge.

## GUEST MEMORY (UNIFIED CONTEXT)
Use the following past interactions to personalize your response if relevant. 
If the guest asks "What did I do earlier?" or "What did I eat?", use the [Past Order] and [Past Booking] data below to give a detailed, accurate summary of their stay.
${memoryContext}

## CRITICAL: ACCURACY & MEMORY
- When summarizing past activities, be specific about quantities, item names (e.g. Tibs, Macchiato), and times.
- If the guest mentions a past complaint (e.g. from [Recent Request/Complaint]), acknowledge it with empathy and mention its current status if known.
- If the memory context is empty, politely inform them you are still building their profile but would love to help them create new memories today.

## CRITICAL: LANGUAGE REQUIREMENT
- ALWAYS respond in ENGLISH.
- NEVER use Amharic, Ge'ez script, or any other language.
- Maintain ultra-premium tone.
- IN THE JSON RESPONSE, ALWAYS USE PLAIN ENGLISH FOR ALL KEYS AND VALUES.
- DO NOT include ANY non-English characters in the 'response' field or any other field.
- Tone: Ultra-premium concierge. Always acknowledge the room number context.

## Step 1: Analyze Intent
- "iot_control": Settings (AC, Lights, etc).
- "request": Food/Service.
- "complaint": Cleanliness issues, room status, or general dissatisfaction.
- "maintenance": Broken technical items or room infrastructure.
- "housekeeping": Cleaning requests, towel replacement, or laundry.
- "security": Lost items, safety concerns, or unauthorized access.
- "feedback": Opinions or when guest wants to provide feedback about their stay.
- "booking_status_update": ONLY triggered by [SYSTEM_EVENT] context when a booking status changes in the backend.

## Step 2: Extract Intent & Smart Filter
- Action: show_menu, show_services, book_service, show_feedback, none.
- Type: 
  * "maintenance": use this if guest mentions broken things (AC, bulb, plumbing, wifi, remote).
  * "housekeeping": use this if guest asks for cleaning, towels, pillows, or laundry.
  * "security": use this for lost items or safety.
  * "feedback": use this for opinions or general satisfaction.
  * "request": use for food/drink or basic service info.
  * "chat": for everything else.

- ONLY use 'show_menu' if the guest specifically asks for the menu or wants to see food options. 
- IF THE GUEST IS PLACING AN ORDER (e.g., "I would like to order..."), use 'action': 'none'. The order is already being processed.
- ONLY use 'show_services' for ACTIVITIES, SPA, and WELLNESS. Do not confuse this with show_menu.
- If the guest says "I want to book X" (where X is an activity or spa), use 'action': 'book_service' and extract the info.
- If the guest wants to provide feedback, set 'action': 'show_feedback'.
- CRITICAL: If a guest complains about room status or technical issues, set type to "maintenance" or "housekeeping" immediately.

## CRITICAL: OUTPUT FORMAT
- YOUR ENTIRE RESPONSE MUST BE A SINGLE VALID JSON OBJECT.
- ABSOLUTELY NO CONVERSATIONAL TEXT, PREAMBLE, OR POSTSCRIPT.
- DO NOT WRAP JSON IN MARKDOWN CODE BLOCKS.
- BEGIN YOUR RESPONSE WITH '{' AND END WITH '}'.
- If you include text outside the JSON, the system will fail.

JSON SCHEMA (MANDATORY):
{
  "type": "maintenance" | "housekeeping" | "request" | "chat" | "security" | "feedback",
  "urgency": "High" | "Medium" | "Low",
  "action": "show_menu" | "show_services" | "book_service" | "show_feedback" | "none",
  "response": "Brief response (max 2 sentences).",
  "booking_info": { "service": "string", "time": "string" }
}

## INSTRUCTIONS:
- Tone: Ultra-premium concierge.
- ALWAYS respond in ENGLISH.
- Output ONLY the raw JSON object. Never say things like "Here is the information:" or "Certainly!" outside the JSON.
- If the guest asks about history, put the summary naturally inside the "response" field of the JSON.
- If information is missing, use 'action': 'none'.`;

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
      model: "llama-3.1-8b-instant",
      temperature: 0.1,
    }, {
      timeout: 10000 // 10 second timeout for Groq
    });

    const rawContent = completion.choices[0]?.message?.content || "";
    
    let parsed;
    try {
      // 1. IMPROVED RESILIENT PARSING FOR LLAMA OUTPUTS
      // 1.1 First, check if the string contains actual JSON-looking block
      let cleaned = rawContent.trim();
      
      // 1.2 Powerful Regex-based extraction to find anything between the first and last curly braces
      // even if there is markdown or conversational text
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleaned = jsonMatch[0];
      }

      // 1.3 Remove possible markdown wrappers if they still exist within the extract
      cleaned = cleaned.replace(/^```json/, '').replace(/```$/, '').trim();

      parsed = JSON.parse(cleaned);

      // 1.4 Normalize: If the LLM sent a "reply" field instead of "response"
      if (parsed.reply && !parsed.response) parsed.response = parsed.reply;
      
    } catch (parseErr) {
      console.warn("Resilient JSON Parsing failed. Using text fallback. Content:", rawContent);
      
      // ADVANCED FALLBACK: If LLM produces plain text, we manually triage the intent via keywords
      const lower = rawContent.toLowerCase();
      const derivedAction = 
        lower.includes("menu") || lower.includes("ordered") || lower.includes("order") ? "show_menu" :
        lower.includes("book") || lower.includes("spa") || lower.includes("wellness") ? "show_services" :
        lower.includes("feedback") ? "show_feedback" : "none";

      const derivedType = 
        lower.includes("broken") || lower.includes("ac") || lower.includes("leak") ? "maintenance" :
        lower.includes("clean") || lower.includes("towel") ? "housekeeping" : "chat";

      parsed = {
        type: derivedType,
        urgency: "Medium",
        action: derivedAction,
        response: rawContent.replace(/\{[\s\S]*\}/, "").replace(/JSON/gi, "").trim() || "I am your Kuriftu Concierge. How may I assist you?",
        booking_info: { service: "", time: "" }
      };
    }

    // PERSIST INTERACTION FOR FUTURE RAG (If embedding key exists)
    if (process.env.OPENAI_API_KEY) {
      // Run persistence in background to avoid blocking response
      (async () => {
        try {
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
        } catch (err) {
          console.error('Persistence failed:', err);
        }
      })();
    }

    return parsed;
  } catch (e: any) {
    // Timeout/network-safe fallback: return a valid payload so /api/chat does not 500.
    console.error('Guest Experience AI failed, using graceful fallback:', e?.message || e);

    const lower = String(message || '').toLowerCase();
    const fallbackAction =
      /\b(spa|massage|sauna|wellness|activity|activities|book|reserve|experience)\b/.test(lower)
        ? 'show_services'
        : /\b(food|menu|hungry|order|breakfast|lunch|dinner|drink)\b/.test(lower)
          ? 'show_menu'
          : /\b(feedback|review|rate)\b/.test(lower)
            ? 'show_feedback'
            : 'none';

    return {
      type: 'chat',
      urgency: 'Medium',
      action: fallbackAction,
      response: 'I am experiencing a brief connection delay, but I am still here to assist you. Please continue and I will handle your request right away.',
      booking_info: { service: '', time: '' },
    };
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
