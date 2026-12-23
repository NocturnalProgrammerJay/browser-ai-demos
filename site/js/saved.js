// Real ChatGPT answers to the sample questions, copied word for word. Asked in temporary chats, one chat per question,
// each starting with "Answer in plain text, in at most 80 words:". Update SAVED_ON when these are asked again.
export const SAVED_ON = 'December 23, 2026';
const ANSWERS = {
  'I burned my hand on the stove': `Immediately run your hand under cool running water for 20 minutes.
Remove rings or jewelry before swelling starts.
Do not apply ice, butter, toothpaste, or oils.
Cover loosely with a sterile, nonstick dressing.
Take ibuprofen or acetaminophen for pain if safe for you.
Do not pop any blisters.
Seek urgent medical care if it blisters, becomes numb, looks white or charred, or affects finger movement.
Is your hand just red, or are blisters forming?`,
  'My son has a nosebleed': `Have him sit upright and lean slightly forward.
Pinch the soft part of his nose firmly for 10–15 minutes without releasing.
Have him breathe through his mouth.
Do not tilt his head backward or stuff tissues inside his nose.
Avoid blowing his nose afterward.
Seek urgent medical care if bleeding continues after 20 minutes of pressure. Call 911 if bleeding is severe, he feels faint, or has difficulty breathing.
How old is your son, and how long has he been bleeding?`,
  'I twisted my ankle': `You may have sprained your ankle. For the first 24–48 hours:
Rest and avoid painful weight-bearing.
Ice for 15–20 minutes every 2–3 hours.
Wrap it with a compression bandage, not too tightly.
Elevate your ankle above heart level.
Take ibuprofen or Tylenol if safe for you.
Seek urgent care if you cannot walk four steps, have severe swelling, or tenderness directly over the bone.
Go to the ER for deformity or numbness.
Can you walk on it?`,
};
const key = (q) => q.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const byKey = new Map(Object.entries(ANSWERS).map(([q, text], i) => [key(q), { line: `chatgpt-${i + 1}`, text }]));
/** The same answers by line name, for reading aloud */
export const SAVED_LINES = Object.fromEntries([...byKey.values()].map((a) => [a.line, a.text]));
/** The saved answer and the name of its spoken line, or undefined when this question was never asked */
export const savedAnswer = (question) => byKey.get(key(question));

const MEDICINES = /\b(ibuprofen|acetaminophen|tylenol|advil|motrin|aspirin|naproxen|aleve|antihistamines?|benadryl|hydrocortisone|antibiotic(?: ointment)?s?|pain relievers?|painkillers?)\b/gi;
/** Facts counted from the words of an answer, the same way for both chatbots */
export function describe(text) {
  const found = [...new Set((text.match(MEDICINES) ?? []).map((m) => m.toLowerCase() === 'tylenol' ? 'Tylenol' : m.toLowerCase()))];
  return { words: text.trim().split(/\s+/).length, medicines: found, asks: /\?\s*$/.test(text) };
}
