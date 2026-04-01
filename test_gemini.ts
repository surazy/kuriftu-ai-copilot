import { processGuestMessage } from './src/lib/gemini.ts';

async function run() {
  try {
    const result = await processGuestMessage("My AC is broken in 101!");
    console.log("Success:", result);
  } catch (err) {
    console.error("Error:", err);
  }
}

run();
