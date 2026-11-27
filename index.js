import { askExpenseAssistant } from "./provider/agent.js";

async function main() {
  const userMessage = process.argv.slice(2).join(" ").trim();

  if (!userMessage) {
    console.log('Usage: npm start -- "I spent 12.50 on lunch under Food"');
    console.log('       npm start -- "Show my latest expenses"');
    console.log('       npm start -- "Give me my spending summary"');
    process.exit(0);
  }

  const answer = await askExpenseAssistant(userMessage);
  console.log("\n" + answer);
}

main().catch(error => {
  console.error("Application error:", error.message);
  process.exit(1);
});
