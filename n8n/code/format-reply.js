// Output guardrail: clean the agent's reply BEFORE the customer sees it.
const raw = String($input.first().json.output ?? '').trim();
const lang = $('Detect language').first().json.replyLanguage ?? 'English';
const handover = raw.includes('[HANDOVER]');              // agent's handover signal
let reply = raw.replaceAll('[HANDOVER]', '').trim();

// 1) Sentences we never send: promises the system cannot keep
const BANNED = [
  /\b(i can|i could|i'd be happy to|i would be happy to|i'll|let me) help you (find|look for|explore|search)\b/i,
  /\bhold on while i connect\b/i,
  /\b(i am|i'm|i will|i'll) (now )?(connect|connecting|transfer|transferring) you\b/i,
  /\b(connect|connecting|transfer|transferring) you\b/i,          // any form: "I can connect you…"
];
const parts = reply.match(/[^.!?؟۔\n]+[.!?؟۔]*[ \t]*|\n+/g) ?? [reply];   // sentences + line breaks
reply = parts.filter((s) => !BANNED.some((re) => re.test(s))).join('').trim();

// 2) Handover: add the real contact path (no live transfer exists)
const CONTACT = {
  English: 'Please contact our support team at support@noorandthread.example (Mon–Sat, 10 AM – 7 PM).',
  Urdu: 'براہِ کرم ہماری سپورٹ ٹیم سے support@noorandthread.example پر رابطہ کریں (پیر تا ہفتہ، صبح 10 سے شام 7 بجے)۔',
  Roman: 'Meharbani kar ke hamari support team se support@noorandthread.example par rabta karein (Mon–Sat, 10 AM – 7 PM).',
};
if (handover && !reply.includes('support@noorandthread.example')) {
  const key = lang.startsWith('Urdu') ? 'Urdu' : lang.startsWith('Roman') ? 'Roman' : 'English';
  reply = `${reply}\n\n${CONTACT[key]}`.trim();
}

// 3) Never send an empty bubble
if (!reply) reply = 'Sorry, I could not process that. Please try again or contact our support team.';
return [{ json: { reply, handover, route: 'agent' } }];   // route: which path answered (agent or quick)
