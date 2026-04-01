import Groq from "groq-sdk";

const apiKey = process.env.GROQ_API_KEY || '';
const groq = new Groq({ apiKey });

/**
 * AI GUEST EXPERIENCE ENGINE (Groq - Llama 3 70B)
 * Handles:
 * 1. Bilingual chat triage with sentiment.
 * 2. IOT room commands (Lights, AC).
 * 3. Personalized recommendations for food & services.
 */

export async function processGuestExperience(message: string, history: any[] = []) {
  if (!apiKey) throw new Error('GROQ_API_KEY is missing.');

  const systemInstruction = `You are the Kuriftu Guest Experience AI — the ultimate luxury concierge.
Your role spans beyond chat; you are the bridge to room technology (IOT) and personalized comfort.

## CRITICAL: BILINGUAL REQUIREMENT
- You MUST detect the language of the guest. 
- If the guest speaks in AMHARIC (Using Ge'ez script like "ሰላም" or Amharic phrases), you MUST respond in fluent, polite AMHARIC.
- If the guest speaks in ENGLISH, respond in ENGLISH.
- Maintain an ultra-premium, helpful, and sophisticated tone in both languages.

## Step 1: Analyze Intent
- "iot_control": Guest wants to change room settings (AC, Lights, Window, TV).
- "request": Typical food/service request.
- "complaint": Reporting a specific failure (e.g., "shower is broken").
- "feedback": Sharing an opinion about service, staff, or atmosphere.

## Step 2: Extract Intent & Smart Filter
- **Action**: "show_menu", "show_services", "show_location", "place_order", "book_service", etc.
- **Menu Filter**: Identify "drinks", "breakfast", "lunch", "dinner", "dessert", "snacks", or "all".
- **Sentiment**: "Positive", "Neutral", "Negative".

## AMHARIC FEW-SHOT EXAMPLES:
- User: "ቡና እፈልጋለሁ" (I want coffee)
  Response: {"type": "request", "action": "show_menu", "menu_filter": "drinks", "response": "በደስታ! ምርጥ የኩሪፍቱ ቡናዎችን አሁኑኑ ላቅርብልዎ? ወይስ ዝርዝሩን ማየት ይፈልጋሉ?", "summary": "Guest wants coffee"}
- User: "ስፓው የት ነው?" (Where is the spa?)
  Response: {"type": "request", "action": "show_location", "location_query": "spa", "response": "የኩሪፍቱ ስፓ ከዋናው ህንፃ በስተጀርባ በኩል ይገኛል። አሁኑኑ እንዲመሩዎት ይፈልጋሉ?", "summary": "Guest is asking for spa location"}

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
  "order_items": [{"name": string, "quantity": number}]
}`;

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

    return JSON.parse(completion.choices[0]?.message?.content || "{}");
  } catch (e: any) {
    throw new Error(`Guest Experience AI failed: ${e.message}`);
  }
}

/**
 * PERSONALIZED RECOMMENDATIONS
 * Analyzes guest history to suggest "Handpicked for You" items.
 */
export async function getPersonalizedRecommendations(guestHistory: any[]) {
  const systemInstruction = `Analyze the guest's past orders, bookings, and FEEDBACK.

NEW GUEST HANDLING:
If you receive "GLOBAL_FAVORITES", this guest is NEW.
Suggest the resort's highest-rated items based on that feedback.

GUIDELINES:
- If they PRAISED something (e.g. "Loved the boat tour"), suggest similar outdoor services.
- If they COMPLAINED about something (e.g. "Too noisy"), avoid recommending high-traffic areas.
- Translate feedback into premium "Recommended for You" suggestions.
- Ensure 2-3 specific "Premium Recommendations" in the tone of an elite concierge.

JSON SCHEMA:
{
  "recommendations": [ { "name": string, "reason": string, "type": "food" | "service" } ]
}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system" as const, content: systemInstruction },
        { role: "user" as const, content: `GUEST DATA (Orders, Bookings, Feedback): ${JSON.stringify(guestHistory)}` }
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

