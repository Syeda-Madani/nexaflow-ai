// Unit test for n8n/code/quick-reply-router.js (free: no n8n, no OpenAI)
// Run: node tests/quick-reply-router.test.mjs
import { readFileSync } from 'node:fs';
const code = readFileSync('n8n/code/quick-reply-router.js', 'utf8');
const run = (message, replyLanguage = 'English') =>
  new Function('$input', code)({ first: () => ({ json: { message, replyLanguage } }) })[0].json;

let fail = 0;
const check = (name, ok) => { if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); };

// Small talk -> quick route
check('"hi" -> greet', run('hi').intent === 'greet');
check('"Hello!" -> greet', run('Hello!').intent === 'greet');
check('"hi noor" -> greet', run('hi noor').intent === 'greet');
check('"Assalam o Alaikum" -> salam', run('Assalam o Alaikum').intent === 'salam');
check('"AOA" -> salam', run('AOA').intent === 'salam');
check('"السلام علیکم" -> salam (Urdu reply)', run('السلام علیکم', 'Urdu (Urdu script)').quickReply.startsWith('وعلیکم'));
check('"thanks!" -> thanks', run('thanks!').intent === 'thanks');
check('"thank you so much" -> thanks', run('thank you so much').intent === 'thanks');
check('"shukriya" -> Roman reply', run('shukriya').quickReply.startsWith('Aap ka shukriya'));
check('"Allah Hafiz" -> bye', run('Allah Hafiz').intent === 'bye');
check('"bye 👋" -> bye', run('bye 👋').intent === 'bye');

// Real questions -> agent (must NOT be caught)
check('"hi, do you have kurtas?" -> agent', run('hi, do you have kurtas?').isSmallTalk === false);
check('"thanks, what is the delivery charge?" -> agent', run('thanks, what is the delivery charge?').isSmallTalk === false);
check('"hello is the shop open?" -> agent', run('hello is the shop open?').isSmallTalk === false);
check('"salam, refund kab milega?" -> agent', run('salam, refund kab milega?').isSmallTalk === false);
check('"history of silk" -> agent (word contains "hi")', run('history of silk').isSmallTalk === false);
check('empty message -> agent', run('').isSmallTalk === false);

console.log(fail ? `\n${fail} failed` : '\nall passed');
process.exit(fail ? 1 : 0);
