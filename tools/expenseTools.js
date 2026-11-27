import fs from "node:fs/promises";

const dataFile = new URL("../data/expenses.json", import.meta.url);

async function readExpenses() {
  try {
    const parsed = JSON.parse(await fs.readFile(dataFile, "utf8"));
    if (!Array.isArray(parsed)) {
      throw new Error("data/expenses.json must contain a JSON array.");
    }
    return parsed;
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeExpenses(expenses) {
  await fs.writeFile(dataFile, JSON.stringify(expenses, null, 2) + "\n", "utf8");
}

// TOOL 1: Add a new expense and return updated totals.
export async function addExpense({ amount, category, description }) {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Expense amount must be a positive number.");
  }
  if (typeof category !== "string" || !category.trim()) {
    throw new Error("A category is required.");
  }
  if (typeof description !== "string" || !description.trim()) {
    throw new Error("A description is required.");
  }

  const expenses = await readExpenses();
  const newExpense = {
    id: `EXP-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    amount: Number(amount.toFixed(2)),
    category: category.trim(),
    description: description.trim(),
    date: new Date().toISOString().slice(0, 10)
  };

  expenses.push(newExpense);
  await writeExpenses(expenses);

  const summary = calculateSummary(expenses);
  return { saved: true, expense: newExpense, ...summary };
}

// TOOL 2: Retrieve expenses, optionally filtered by category.
export async function listExpenses({ category, limit }) {
  const expenses = await readExpenses();
  let filtered = expenses;

  if (category && category.trim()) {
    filtered = filtered.filter(
      item => item.category.toLowerCase() === category.trim().toLowerCase()
    );
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
  const selected = filtered.slice(-safeLimit).reverse();

  return {
    count: selected.length,
    totalMatchingExpenses: filtered.length,
    expenses: selected
  };
}

// TOOL 3: Calculate all-time and category-wise spending totals.
export async function getSpendingSummary() {
  const expenses = await readExpenses();
  return calculateSummary(expenses);
}

function calculateSummary(expenses) {
  const categoryTotals = {};
  for (const item of expenses) {
    categoryTotals[item.category] = (categoryTotals[item.category] || 0) + item.amount;
  }

  const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0);
  return {
    expenseCount: expenses.length,
    totalSpent: Number(totalSpent.toFixed(2)),
    categoryTotals: Object.fromEntries(
      Object.entries(categoryTotals).map(([key, value]) => [
        key,
        Number(value.toFixed(2))
      ])
    )
  };
}

// Export all tool definitions and their matching JavaScript handlers together.
export const expenseTools = [
  {
    type: "function",
    function: {
      name: "add_expense",
      description: "Save a new expense in the local expense file. Use when the user reports a new expense. Never invent missing details.",
      parameters: {
        type: "object",
        properties: {
          amount: { type: "number", description: "Expense amount in the user's chosen currency." },
          category: { type: "string", description: "Expense category, for example Food, Transport, Bills, or Shopping." },
          description: { type: "string", description: "Short description of the purchase or payment." }
        },
        required: ["amount", "category", "description"],
        additionalProperties: false
      }
    }
  },
  {
    type: "function",
    function: {
      name: "list_expenses",
      description: "Show the most recent saved expenses. Can optionally filter by category and limit the number of records.",
      parameters: {
        type: "object",
        properties: {
          category: { type: "string", description: "Optional category filter. Use an empty string for all categories." },
          limit: { type: "integer", description: "Maximum number of records to return, from 1 to 100." }
        },
        required: ["category", "limit"],
        additionalProperties: false
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_spending_summary",
      description: "Calculate total spending, number of expenses, and category-wise totals from all saved expenses.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
        additionalProperties: false
      }
    }
  }
];

export const toolHandlers = {
  add_expense: addExpense,
  list_expenses: listExpenses,
  get_spending_summary: getSpendingSummary
};
