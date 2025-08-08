import OpenAI from "openai";
import "dotenv/config";
import fs from "fs";

const MODEL = "text-embedding-3-small";
const OUTPUT_JSON  = "embeddings.json";
const sentences = [
  "The sky is clear today.",
  "It's a sunny day without clouds.",
  "There are no clouds in the blue sky.",
  "I love eating pizza.",
];
const start = Date.now();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const resp = await openai.embeddings.create({
  model: MODEL,
  input: sentences,
});
const duration = (Date.now() - start) / 1000;

const records = resp.data.map((row, i) => ({
  id: i,
  text: sentences[i],
  embedding: row.embedding,
}));

const out = {
  model: MODEL,
  duration_sec: duration,
  total_tokens: resp.usage?.total_tokens ?? null,
  records,
};

fs.writeFileSync(OUTPUT_JSON, JSON.stringify(out, null, 2), "utf8");

console.log(`✅ Saved ${records.length} embeddings to ${OUTPUT_JSON}`);
console.log(`⏱️  Time: ${duration}s`);
console.log(`🔢 Tokens: ${resp.usage?.total_tokens ?? "N/A"}`);
console.log(`🔍 First embedding (first 5 vals):`, records[0].embedding.slice(0, 5));
