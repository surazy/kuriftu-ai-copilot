const { GoogleGenerativeAI } = require("@google/generative-ai");
const dotenv = require("dotenv");
dotenv.config({ path: ".env.local" });

async function listModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  try {
    // There isn't a direct listModels in the JS SDK that works easily without auth, 
    // but we can try to probe a few common ones.
    const models = ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-2.0-flash"];
    for (const m of models) {
      try {
        const model = genAI.getGenerativeModel({ model: m });
        const result = await model.generateContent("test");
        console.log(`[PASS] ${m}`);
      } catch (e) {
        console.log(`[FAIL] ${m}: ${e.message}`);
      }
    }
  } catch (err) {
    console.error("Error listing models:", err);
  }
}

listModels();
