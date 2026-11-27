import { groq, model } from "./groq.js";
import { expenseTools, toolHandlers } from "../tools/expenseTools.js";

const systemPrompt = `You are a helpful personal expense assistant.
Use add_expense when the user reports a new expense.
Use list_expenses when the user asks to see their saved transactions.
Use get_spending_summary when the user asks for totals or a spending breakdown.
Never claim an action succeeded unless its tool returned a successful result.
Do not invent amounts, categories, descriptions, or saved records.
The application stores one currency consistently; do not assume or convert currencies.
If required information for a new expense is missing, ask the user instead of guessing.`;

export async function askExpenseAssistant(userMessage) {
  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage }
  ];

  // Model-call/tool-execution loop is kept in the provider layer.
  let response = await groq.chat.completions.create({
    model,
    messages,
    tools: expenseTools,
    tool_choice: "auto"
  });

  while (response.choices[0].message.tool_calls?.length) {
    const assistantMessage = response.choices[0].message;
    messages.push(assistantMessage);

    for (const toolCall of assistantMessage.tool_calls) {
      const toolName = toolCall.function.name;
      const handler = toolHandlers[toolName];

      if (!handler) {
        throw new Error(`The model requested an unknown tool: ${toolName}`);
      }

      let toolResult;
      try {
        const args = JSON.parse(toolCall.function.arguments || "{}");
        toolResult = await handler(args);
      } catch (error) {
        toolResult = { success: false, error: error.message };
      }

      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify(toolResult)
      });
    }

    response = await groq.chat.completions.create({
      model,
      messages,
      tools: expenseTools,
      tool_choice: "auto"
    });
  }

  return response.choices[0].message.content || "I couldn't generate a response.";
}
