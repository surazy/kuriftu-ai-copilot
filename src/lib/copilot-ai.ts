import Groq from "groq-sdk";

const apiKey = process.env.GROQ_API_KEY || '';
const groq = new Groq({ apiKey });

/**
 * Manager's Operational Analyst AI
 * Injects current resort state (requests, orders, bookings) and provides 
 * root-cause analysis and recommended actions.
 */
export async function analyzeOperations(query: string, state: any) {
  if (!apiKey) throw new Error('GROQ_API_KEY is missing.');

  const systemInstruction = `You are the Kuriftu Operations Analyst AI — a sophisticated business intelligence copilot for the resort manager.
Your goal is to transform raw resort data into actionable operational insights.

You have access to the CURRENT STATE of the resort:
- OPEN REQUESTS: (Complaints, maintenance, room service)
- PENDING ORDERS: (Food & Beverage requests)
- UPCOMING BOOKINGS: (Spa, activities, tours)

When the manager asks a question, you must respond with:
1. **Explanation**: A brief, professional summary of the current situation.
2. **Root Cause**: Identify patterns or underlying issues (e.g., "Frequent AC complaints in 200-series rooms suggest a block-wide cooling system leak").
3. **Recommended Action**: Precise, immediate steps for staff (e.g., "Dispatch the senior plumber to Section B and temporarily relocate guests in 205").

RESPOND ONLY IN VALID JSON matching this schema:
{
  "explanation": string,
  "root_cause": string,
  "recommendation": string
}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: `CURRENT DATA: ${JSON.stringify(state)}\n\nMANAGER QUESTION: ${query}` }
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      temperature: 0.3, // Slightly higher for analytical reasoning
    });

    return JSON.parse(completion.choices[0]?.message?.content || "{}");
  } catch (error: any) {
    console.error('Copilot AI Error:', error);
    throw new Error(`Analysis failed: ${error.message}`);
  }
}

/**
 * Automated Insight Generator
 * Runs on dashboard load/refresh to provide 2-3 bullet point "Flash Insights".
 */
export async function generateAutoInsights(data: any) {
  if (!apiKey) throw new Error('GROQ_API_KEY is missing.');

  const systemInstruction = `Analyze the provided resort data and extract exactly 2-3 sharp, critical "Flash Insights" for the dashboard.
Focus on:
- Spikes in complaints (e.g. "Maintenance issues up 50% vs yesterday")
- Operational bottlenecks (e.g. "Room service avg delay is 45 mins")
- Revenue opportunities (e.g. "Low spa occupancy for the morning — consider a 10% guest discount")

RESPOND ONLY IN VALID JSON matching this schema:
{
  "insights": [
    { "title": string, "detail": string, "urgency": "High" | "Medium" | "Low" }
  ]
}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: `CURRENT DATA: ${JSON.stringify(data)}` }
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      temperature: 0.2,
    });

    const result = JSON.parse(completion.choices[0]?.message?.content || "{\"insights\": []}");
    return result.insights;
  } catch (error: any) {
    console.error('Insights AI Error:', error);
    return [];
  }
}
