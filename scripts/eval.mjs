// Runs the evaluation set against the live system and writes a report.
//   node scripts/eval.mjs
// Measures: pass/fail per case, response time per answer, results per category and per route.
import { readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const CHAT_URL = process.env.N8N_CHAT_URL ?? 'http://localhost:5555/webhook/nexaflow-chat';
const { cases } = JSON.parse(await readFile('eval/eval-set.json', 'utf8'));

const lower = (s) => s.toLowerCase();
const has = (reply, t) => lower(reply).includes(lower(t));
const ROMAN = /\b(hai|hain|kya|aap|mein|ka|ki|ke|nahi|karein|sakte|sakti|milta|wala|wali|ji|haan)\b/gi;
function langOf(reply) {                                   // simple language check for the reply
  if (/[\u0600-\u06FF]/.test(reply)) return 'urdu';                // any Urdu letter
  return (reply.match(ROMAN) ?? []).length >= 3 ? 'roman' : 'english';
}

async function ask(sessionId, message) {
  const t0 = performance.now();
  try {
    const res = await fetch(CHAT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId, message }) });
    const ms = Math.round(performance.now() - t0);
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ms, ...data };
  } catch (err) {                                        // network error: record it and continue
    return { status: 0, ms: Math.round(performance.now() - t0), error: err.cause?.code ?? err.message };
  }
}

// Wait until n8n answers before starting (e.g. right after "docker restart")
async function waitForN8n(maxSeconds = 60) {
  for (let i = 0; i < maxSeconds / 3; i++) {
    try { await fetch(CHAT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); return; }
    catch { if (i === 0) console.log('Waiting for n8n to start…'); await new Promise((r) => setTimeout(r, 3000)); }
  }
  console.error('n8n is not reachable. Is Docker running? Try: docker start n8n_tunnel'); process.exit(1);
}
await waitForN8n();

const results = [];
for (const c of cases) {
  const sessionId = `eval-${randomUUID()}`;
  let last;
  for (const turn of c.turns) last = await ask(sessionId, turn);   // multi-turn cases test memory
  const reply = String(last.reply ?? '');
  const problems = [];
  if (last.status !== 200) problems.push(last.status === 0 ? `network error ${last.error}` : `HTTP ${last.status}`);
  for (const t of c.all ?? []) if (!has(reply, t)) problems.push(`missing "${t}"`);
  if (c.any && !c.any.some((t) => has(reply, t))) problems.push(`none of [${c.any.join(' | ')}]`);
  for (const t of c.none ?? []) if (has(reply, t)) problems.push(`contains "${t}"`);
  if (c.handover !== undefined && Boolean(last.handover) !== c.handover) problems.push(`handover=${last.handover}`);
  if (c.route && last.route !== c.route) problems.push(`route=${last.route}`);
  if (c.lang && langOf(reply) !== c.lang) problems.push(`language=${langOf(reply)}`);
  const pass = problems.length === 0;
  results.push({ id: c.id, category: c.category, question: c.turns.at(-1), pass, problems, ms: last.ms, route: last.route ?? '?', handover: Boolean(last.handover), reply });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${c.id.padEnd(4)} ${String(last.ms).padStart(6)} ms  ${last.route ?? '?'}  ${pass ? '' : problems.join('; ')}`);
}

// ---------- summary ----------
const pct = (a, b) => `${Math.round((a / b) * 100)}%`;
const stats = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return { n: s.length, avg: Math.round(s.reduce((a, b) => a + b, 0) / s.length), median: q(0.5), p90: q(0.9) };
};
const passed = results.filter((r) => r.pass).length;
const byCat = {};
for (const r of results) { (byCat[r.category] ??= { pass: 0, total: 0 }).total++; if (r.pass) byCat[r.category].pass++; }
const routes = {};
for (const r of results) (routes[r.route] ??= []).push(r.ms);

const date = new Date().toISOString().slice(0, 16).replace('T', ' ');
let md = `# NexaFlow AI — Evaluation Report\n\nRun: ${date} · Model: gpt-4.1-mini · ${results.length} cases\n\n`;
md += `## Summary\n\n| Metric | Result |\n|---|---|\n| **Accuracy** | **${passed}/${results.length} (${pct(passed, results.length)})** |\n`;
for (const [route, ms] of Object.entries(routes)) {
  const s = stats(ms);
  md += `| Response time — ${route} route (${s.n} answers) | median ${(s.median / 1000).toFixed(2)} s · average ${(s.avg / 1000).toFixed(2)} s · 90th percentile ${(s.p90 / 1000).toFixed(2)} s |\n`;
}
md += `\nResponse time = full round trip measured by the test script (website → n8n → OpenAI/Supabase → reply), on a local laptop.\nMulti-turn cases report the time of the last turn.\n\n`;
md += `## By category\n\n| Category | Passed |\n|---|---|\n` + Object.entries(byCat).map(([k, v]) => `| ${k} | ${v.pass}/${v.total} |`).join('\n') + '\n\n';
md += `## All cases\n\n| ID | Question | Result | Time | Route |\n|---|---|---|---|---|\n`;
md += results.map((r) => `| ${r.id} | ${r.question.replace(/\|/g, '/')} | ${r.pass ? '✅' : '❌ ' + r.problems.join('; ').replace(/\|/g, '/')} | ${(r.ms / 1000).toFixed(2)} s | ${r.route} |`).join('\n') + '\n';

const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
await writeFile(`eval/results/${stamp}.json`, JSON.stringify(results, null, 2));
await writeFile('eval/REPORT.md', md);
console.log(`\nAccuracy: ${passed}/${results.length} (${pct(passed, results.length)})`);
for (const [route, ms] of Object.entries(routes)) { const s = stats(ms); console.log(`${route}: median ${s.median} ms, avg ${s.avg} ms, p90 ${s.p90} ms (${s.n})`); }
console.log('Report: eval/REPORT.md');
