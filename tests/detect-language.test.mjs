// Unit test for n8n/code/detect-language.js (free: no n8n, no OpenAI)
// Run: node tests/detect-language.test.mjs
import { readFileSync } from 'node:fs';
const code = readFileSync('n8n/code/detect-language.js', 'utf8');
const run = (message) => new Function('$input', code)({ first: () => ({ json: { message } }) })[0].json.replyLanguage;
const cases = [
  ['Hi! Do you have any kurtas?', 'English'],
  ['Do you deliver to Quetta?', 'English'],
  ['What are the main colors of the silk dupatta?', 'English'],
  ['Where is my order #4512? It has been a week.', 'English'],
  ['کیا آپ کیش آن ڈیلیوری قبول کرتے ہیں؟', 'Urdu'],
  ['Mujhe black chiffon suit chahiye, price kya hai?', 'Roman'],
  ['Mujhe lawn kurta chahiye, kitne ka hai?', 'Roman'],
  ['Delivery kab tak hogi?', 'Roman'],
  ['Return policy kya hai?', 'Roman'],
];
let fail = 0;
for (const [m, want] of cases) {
  const got = run(m); const ok = got.startsWith(want);
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${got.padEnd(46)} ${m}`);
}
console.log(fail ? `${fail} failed` : "all passed"); process.exit(fail ? 1 : 0);
