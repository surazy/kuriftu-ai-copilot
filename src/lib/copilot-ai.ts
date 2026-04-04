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
      model: "llama-3.1-8b-instant", // CHANGED: More reliable, faster model for operational tasks
      response_format: { type: "json_object" },
      temperature: 0.3,
    }, {
      timeout: 15000 // ADDED: 15s timeout to prevent Vercel gateway timeout
    });

    const content = completion.choices[0]?.message?.content || "{}";
    return JSON.parse(content);
  } catch (error: any) {
    console.error('Copilot AI Error:', error);
    // Graceful fallback for the UI
    return {
      explanation: "I am experiencing a temporary connection delay with the resort's operational data.",
      root_cause: "High latency in external LLM providers or network congestion.",
      recommendation: "Please try refreshing the dashboard or contact IT if the issue persists for more than 5 minutes."
    };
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

/**
 * AI-Powered Staff Scheduling
 * Analyzes occupancy and booking density to suggest optimal department staffing.
 */
export async function optimizeStaffing(data: any) {
  if (!apiKey) throw new Error('GROQ_API_KEY is missing.');

  const systemInstruction = `You are a Resort Workforce Optimization AI. 
Review current occupancy, pending food orders, and upcoming spa/activity bookings to recommend staff distribution across departments.

GOALS:
- Balance guest-to-staff ratio.
- Predict peak meal times and spa hours.
- Suggest "Floating" staff placement.

RESPOND IN VALID JSON:
{
  "recommendations": [
    { "department": string, "required_staff": number, "logic": string, "urgency": "High" | "Medium" }
  ],
  "peak_hours": [ { "time": string, "reason": string } ]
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
    return JSON.parse(completion.choices[0]?.message?.content || "{}");
  } catch (e) {
    return { error: "Failed to optimize staffing" };
  }
}

/**
 * Predictive Maintenance AI
 * Scans historical maintenance requests for recurring failures and predicts upcoming risks.
 */
export async function predictMaintenance(requests: any[]) {
  if (!apiKey) throw new Error('GROQ_API_KEY is missing.');

  const systemInstruction = `You are a Predictive Maintenance Specialist.
Analyze the following maintenance log to find recurring patterns and predict which resort components are likely to fail next.

Look for:
- Correlation between room blocks and specific issues (e.g. plumbing).
- Frequency trends over the last few days.
- Severity escalation.

RESPOND IN VALID JSON:
{
  "risk_zones": [
    { "asset": string, "room_block": string, "failure_probability": string, "root_cause": string }
  ],
  "preventative_actions": [ string ]
}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: `MAINTENANCE LOG: ${JSON.stringify(requests)}` }
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      temperature: 0.1,
    });
    return JSON.parse(completion.choices[0]?.message?.content || "{}");
  } catch (e) {
    return { error: "Failed to run maintenance prediction" };
  }
}

/**
 * DEEP CUSTOMER FEEDBACK ANALYSIS
 * Scans for recurring negative sentiments and proposes long-term resort improvements.
 */
export async function analyzeCustomerFeedback(history: any[]) {
  if (!apiKey) throw new Error('GROQ_API_KEY is missing.');

  const systemInstruction = `You are a Resort Experience Architect.
Review the following guest messages/complaints and provide a strategic analysis.

GOALS:
1. Identify the Top 3 "Experience Bottlenecks".
2. Recommend specific "Solution Archetypes" (e.g., Staff Retraining, Asset Replacement, Process Change).
3. Estimate the impact on guest satisfaction if solved.

RESPOND IN VALID JSON:
{
  "bottlenecks": [
    { "issue": string, "frequency_count": number, "proposed_solution": string, "impact_score": string }
  ],
  "strategic_recommendation": string
}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: `GUEST FEEDBACK LOG: ${JSON.stringify(history)}` }
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      temperature: 0.2,
    });
    return JSON.parse(completion.choices[0]?.message?.content || "{}");
  } catch (e) {
    return { error: "Failed to analyze feedback strategically" };
  }
}


