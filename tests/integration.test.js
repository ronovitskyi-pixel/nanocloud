import { executeArenaJob } from '../server/src/services/automation.js';

async function verifyPipeline() {
  console.log("⏳ Starting end-to-end worker loop validation against target mock parameters...");
  try {
    const result = await executeArenaJob("gpt-4o", "Verify status signature returns code 200 OK.");
    if(result) {
      console.log("✅ Validation Succeeded! Returned Data Payload Output Length:", result.length);
      process.exit(0);
    }
  } catch (error) {
    console.error("❌ Component Automation Pipeline Failure Detected:", error);
    process.exit(1);
  }
}
verifyPipeline();
