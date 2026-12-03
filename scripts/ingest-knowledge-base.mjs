// Sends every knowledge-base/*.md file to the n8n ingestion webhook.
// Run from the project root:  node scripts/ingest-knowledge-base.mjs
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

// n8n listens on laptop port 5555; override with N8N_INGEST_URL if it changes
const INGEST_URL = process.env.N8N_INGEST_URL ?? 'http://localhost:5555/webhook/nexaflow-ingest';
const KB_DIR = path.resolve('knowledge-base');

const files = (await readdir(KB_DIR)).filter((f) => f.endsWith('.md')).sort();
if (files.length === 0) {
  console.error(`No .md files found in ${KB_DIR}. Are you in the project root folder?`);
  process.exit(1);
}

let failed = 0;
for (const file of files) {
  const source = path.basename(file, '.md');                    // "delivery.md" -> "delivery"
  const content = await readFile(path.join(KB_DIR, file), 'utf8');
  try {
    const res = await fetch(INGEST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source, content }),
    });
    const text = await res.text();                               // read as text: errors may not be JSON
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${text}`);
    const data = JSON.parse(text);
    console.log(`✔ ${source}: ${data.chunks} chunk(s) saved`);
  } catch (err) {
    failed++;
    console.error(`✘ ${source}: ${err.message}`);
  }
}
console.log(failed ? `\nDone with ${failed} error(s).` : '\nAll files ingested.');
process.exit(failed ? 1 : 0);
