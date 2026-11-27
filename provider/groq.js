import "dotenv/config";
import OpenAI from "openai";

// Provider configuration lives here, not in the application entry point.
const apiKey = process.env.GROQ_API_KEY;

if (!apiKey) {
  throw new Error("Missing GROQ_API_KEY. Copy .env.example to .env and add your Groq API key.");
}

export const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

export const groq = new OpenAI({
  apiKey,
  baseURL: "https://api.groq.com/openai/v1"
});
