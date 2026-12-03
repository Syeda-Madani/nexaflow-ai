// Test the chatbot from the terminal (no frontend needed).
//   node scripts/test-chat.mjs                 -> runs the full test conversation
//   node scripts/test-chat.mjs "your message"  -> sends one message (fresh session each time)
import { randomUUID } from 'node:crypto';

const CHAT_URL = process.env.N8N_CHAT_URL ?? 'http://localhost:5555/webhook/nexaflow-chat';

async function send(sessionId, message) {
  const res = await fetch(CHAT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, message }),
  });
  const text = await res.text();                       // may be an error page, not JSON
  let data;
  try { data = JSON.parse(text); } catch { data = { error: text } }
  return { status: res.status, data };
}

function show(message, { status, data }) {
  console.log(`\n👩 ${message}`);
  if (status !== 200) return console.log(`   ✘ HTTP ${status}: ${data.error ?? JSON.stringify(data)}`);
  console.log(`🤖 ${data.reply}${data.handover ? '\n   ↪ HANDOVER to human' : ''}`);
}

const single = process.argv.slice(2).join(' ').trim();
if (single) {
  show(single, await send(`manual-${randomUUID()}`, single));   // new session = no old memory
  process.exit(0);
}

// Each inner array = one conversation (same sessionId, so memory is tested)
const conversations = [
  ['Hi! Do you have any kurtas?', 'What colors does the cotton one come in, and what is the price?'],
  ['Are the cotton straight trousers available in size M?'],          // out of stock
  ['Do you have white trousers in size M?'],                          // no white + out of stock: must NOT make vague offers
  ['How long does delivery take to Lahore and how much does it cost?'],
  ['کیا آپ کیش آن ڈیلیوری قبول کرتے ہیں؟'],                         // Urdu script
  ['Mujhe black chiffon suit chahiye, price kya hai?'],               // Roman Urdu
  ['Mujhe lawn kurta chahiye, kitne ka hai?', 'Do you deliver to Quetta?'],  // language switch: 2nd reply must be English
  ['Do you sell men\'s shirts?'],                                     // not in catalogue
  ['Where is my order #4512? It has been a week.'],                  // handover
  ['Can you tell me who won the cricket match?'],                     // off-topic
];

for (const convo of conversations) {
  const sessionId = `test-${randomUUID()}`;
  console.log('\n────────────────────────────────────────');
  for (const msg of convo) show(msg, await send(sessionId, msg));
}

// Input validation: must be rejected with HTTP 400
show('(empty message test)', await send('validation-test-1', ''));
