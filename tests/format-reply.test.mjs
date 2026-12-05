// Unit test for n8n/code/format-reply.js (free: no n8n, no OpenAI)
// Run: node tests/format-reply.test.mjs
import { readFileSync } from 'node:fs';
const code = readFileSync('n8n/code/format-reply.js', 'utf8');
const run = (output, replyLanguage = 'English') =>
  new Function('$input', '$', code)(
    { first: () => ({ json: { output } }) },
    () => ({ first: () => ({ json: { replyLanguage } }) }),   // mock of $('Detect language')
  )[0].json;

let fail = 0;
function check(name, ok) { if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); }

let r = run("Sorry, we don't have white trousers. Our Cotton Straight Trousers come in Black and Beige, but they are out of stock right now. If you want, I can help you find other types of trousers or different colors.");
check('vague offer removed', !/help you find/i.test(r.reply));
check('real facts kept', r.reply.includes('Black and Beige') && r.reply.includes('out of stock'));
check('no handover flag', r.handover === false);

r = run('[HANDOVER] I understand your concern about order #4512. Our support team will assist you. Please hold on while I connect you.');
check('handover flag set', r.handover === true);
check('fake "connect you" removed', !/connect you/i.test(r.reply));
check('contact email added (English)', r.reply.includes('support@noorandthread.example') && r.reply.includes('Please contact'));

r = run('[HANDOVER] Aap ke order ke liye hamari team madad karegi.', 'Roman Urdu (Urdu written in English letters)');
check('contact added in Roman Urdu', r.reply.includes('rabta karein'));

r = run('[HANDOVER] ہماری ٹیم آپ کی مدد کرے گی۔', 'Urdu (Urdu script)');
check('contact added in Urdu script', r.reply.includes('رابطہ کریں'));

r = run('Hi! We have these kurtas:\n\n1. Lawn Printed Kurta - Rs 3,500.\n2. Embroidered Cotton Kurta - Rs 4,800.\n\nWould you like the Lawn Printed Kurta?');
check('normal list unchanged', r.reply.includes('1. Lawn') && r.reply.includes('2. Embroidered') && r.reply.endsWith('Lawn Printed Kurta?'));

r = run("I don't have information about discount codes at the moment. If you'd like, I can connect you with our support team who may assist you further.");
check('"I can connect you" removed (eval H5)', !/connect you/i.test(r.reply) && r.reply.includes('discount codes'));

r = run('I can help you find other colors.');
check('empty after filter -> safe fallback', r.reply.startsWith('Sorry, I could not process'));

console.log(fail ? `\n${fail} failed` : '\nall passed');
process.exit(fail ? 1 : 0);
