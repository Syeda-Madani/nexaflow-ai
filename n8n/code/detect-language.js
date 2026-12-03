// Decide the reply language in code (100% consistent, unlike asking the model)
const item = $input.first().json;
const msg = String(item.message ?? '');

// Common Roman Urdu words. Avoid words that are also normal English ("main", "to", "me").
const ROMAN_URDU = new Set([
  'hai', 'hain', 'kya', 'kia', 'chahiye', 'chahye', 'chaiye', 'mujhe', 'muje', 'kitne', 'kitna',
  'aap', 'ka', 'ki', 'ke', 'mein', 'nahi', 'nahin', 'nhi', 'kar', 'karo', 'karein', 'krna',
  'hoga', 'bhi', 'kab', 'kaise', 'kahan', 'haan', 'ji', 'theek', 'acha', 'achha', 'wala', 'wali',
  'dikhao', 'batao', 'bataen', 'yeh', 'woh', 'sakta', 'sakti', 'haal', 'shukriya', 'mera', 'meri',
  'hogi', 'tak', 'sakte', 'milega', 'milegi', 'dein', 'chahti', 'chahta', 'raha', 'rahi',
]);

let replyLanguage = 'English';
if (/[؀-ۿ]/.test(msg)) {                       // any Urdu/Arabic-script letter
  replyLanguage = 'Urdu (Urdu script)';
} else {
  const words = msg.toLowerCase().match(/[a-z]+/g) ?? [];
  const hits = words.filter((w) => ROMAN_URDU.has(w)).length;
  if (hits >= 2) replyLanguage = 'Roman Urdu (Urdu written in English letters)';
}
return [{ json: { ...item, replyLanguage } }];
