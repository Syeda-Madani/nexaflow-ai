// Quick-reply router: answers PURE small talk instantly, without calling the LLM.
// Only the whole message counts: "hi" -> quick reply, "hi, do you have kurtas?" -> agent.
const item = $input.first().json;
const lang = item.replyLanguage ?? 'English';
const key = lang.startsWith('Urdu') ? 'Urdu' : lang.startsWith('Roman') ? 'Roman' : 'English';

// Normalise: lowercase, remove punctuation/emoji, collapse spaces
const text = String(item.message ?? '')
  .toLowerCase()
  .replace(/[^\p{L}\p{N}\s]/gu, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const INTENTS = {
  salam: ['salam', 'salaam', 'aoa', 'assalam o alaikum', 'assalamualaikum', 'assalamu alaikum', 'asalam o alaikum',
          'asalamualaikum', 'as salam u alaikum', 'assalam u alaikum', 'السلام علیکم', 'اسلام علیکم', 'سلام', 'السلام عليكم'],
  greet: ['hi', 'hii', 'hello', 'hey', 'helo', 'hy', 'good morning', 'good afternoon', 'good evening'],
  thanks: ['thanks', 'thank you', 'thank u', 'thanks a lot', 'thx', 'ty', 'shukriya', 'shukria', 'jazakallah',
           'jazak allah', 'شکریہ', 'بہت شکریہ', 'جزاک اللہ'],
  bye: ['bye', 'goodbye', 'good bye', 'allah hafiz', 'khuda hafiz', 'اللہ حافظ', 'خدا حافظ'],
};

const REPLIES = {
  salam: {
    English: "Wa Alaikum Assalam! I'm Noor, the Noor & Thread assistant. How can I help you today? You can ask about our products, prices, delivery, returns or payments.",
    Roman: 'Wa Alaikum Assalam! Main Noor hoon, Noor & Thread ki assistant. Aap products, prices, delivery, returns ya payments ke baare mein pooch sakte hain.',
    Urdu: 'وعلیکم السلام! میں نور ہوں، نور اینڈ تھریڈ کی اسسٹنٹ۔ آپ پروڈکٹس، قیمتوں، ڈیلیوری، واپسی یا ادائیگی کے بارے میں پوچھ سکتے ہیں۔',
  },
  greet: {
    English: "Hello! I'm Noor, the Noor & Thread assistant. How can I help you today? You can ask about our products, prices, delivery, returns or payments.",
    Roman: 'Hello! Main Noor hoon, Noor & Thread ki assistant. Aap products, prices, delivery, returns ya payments ke baare mein pooch sakte hain.',
    Urdu: 'ہیلو! میں نور ہوں، نور اینڈ تھریڈ کی اسسٹنٹ۔ آپ پروڈکٹس، قیمتوں، ڈیلیوری، واپسی یا ادائیگی کے بارے میں پوچھ سکتے ہیں۔',
  },
  thanks: {
    English: "You're welcome! Is there anything else I can help you with?",
    Roman: 'Aap ka shukriya! Kya main kisi aur cheez mein madad kar sakti hoon?',
    Urdu: 'آپ کا بہت شکریہ! کیا میں کسی اور چیز میں مدد کر سکتی ہوں؟',
  },
  bye: {
    English: 'Thank you for visiting Noor & Thread. Have a great day!',
    Roman: 'Noor & Thread visit karne ka shukriya. Allah Hafiz!',
    Urdu: 'نور اینڈ تھریڈ آنے کا شکریہ۔ اللہ حافظ!',
  },
};

// Allow a tiny prefix/suffix such as "hi noor" or "thanks ji"
const EXTRA = new Set(['noor', 'ji', 'jee', 'there', 'so', 'much', 'dear']);
function matches(phrase) {
  if (text === phrase) return true;
  if (!text.startsWith(phrase + ' ') && !text.endsWith(' ' + phrase)) return false;
  const rest = text.replace(phrase, '').trim().split(' ');
  return rest.every((w) => EXTRA.has(w));
}

let intent = null;
for (const [name, phrases] of Object.entries(INTENTS)) {
  if (phrases.some(matches)) { intent = name; break; }
}

// Roman Urdu detector needs 2 words; salam/thanks in Roman are clear signals on their own
let replyKey = key;
if (intent && key === 'English' && /\b(shukriya|shukria|khuda|allah hafiz)\b/.test(text)) replyKey = 'Roman';

return [{ json: { ...item, isSmallTalk: intent !== null, intent, quickReply: intent ? REPLIES[intent][replyKey] : '' } }];
