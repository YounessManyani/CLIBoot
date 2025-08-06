import OpenAI from "openai";
import "dotenv/config";
import { encode } from "gpt-3-encoder";
import fs from "fs";
import minimist from "minimist";

const MODEL = "gpt-3.5-turbo";
const COST_PER_1K = 0.0015;
const LOG_FILE = "log.txt";
const TEMPLATE_FILE = "prompt.txt";

function buildPrompt({ description, rawPrompt }) {
  if (!description) return rawPrompt;

  const template = fs.readFileSync(TEMPLATE_FILE, "utf8");
  return template.replace("{{description}}", description);
}

function tokenCount(text) {
  return encode(text).length;
}

function estimateCost(tokens) {
  return (tokens / 1_000) * COST_PER_1K;
}

function logLine({ timestamp, prompt, tokens, cost }) {
  return `[${timestamp}] Prompt: "${prompt}" | Tokens: ${tokens} | Cost: $${cost.toFixed(
    6
  )}\n`;
}

function appendLog(line) {
  fs.appendFileSync(LOG_FILE, line, "utf8");
}

async function main() {
  const args = minimist(process.argv.slice(2));
  const rawPrompt = args._.join(" ");
  const description = args.desc || null;
  const systemRole = args.role || null;
  const jsonMode = args.json || Boolean(description);

  if (!rawPrompt && !description) {
    console.error(
      'Usage: node ask.js [--role "sys msg"] [--json] [--desc "proj desc"] "your prompt"'
    );
    process.exit(1);
  }

  const prompt = buildPrompt({ description, rawPrompt });
  const tokens = tokenCount(prompt);
  const estimatedCost = estimateCost(tokens);

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const messages = [
    ...(systemRole ? [{ role: "system", content: systemRole }] : []),
    { role: "user", content: prompt },
  ];

  let answer;
  try {
    const resp = await openai.chat.completions.create({
      model: MODEL,
      messages,
    });
    answer = resp.choices[0].message.content;
  } catch (err) {
    console.error("OpenAI request failed:", err.message);
    process.exit(1);
  }

  if (jsonMode) {
    try {
      console.log("JSON Output:\n", JSON.parse(answer));
    } catch {
      console.log("Raw Output (not valid JSON):\n", answer);
    }
  } else {
    console.log("Answer:\n", answer);
  }

  appendLog(
    logLine({
      timestamp: new Date().toISOString(),
      prompt,
      tokens,
      cost: estimatedCost,
    })
  );
}

main().catch((e) => {
  console.error("Unexpected error:", e);
  process.exit(1);
});
