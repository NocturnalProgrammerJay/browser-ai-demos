// The first-aid guide, the emergency rules, and the choice of section. No page code in here, so tests can run it.
// `steps` keep the project's guide wording. `asks` are example questions used only for matching.

export const GUIDE = [
  { id: 'cuts', title: 'Cuts and scrapes', steps: ['Wash your hands thoroughly.', 'Clean the wound gently with mild soap and warm water.', 'Apply an over-the-counter antibiotic ointment.', 'Cover the wound with a clean bandage or sterile dressing.', 'Keep the wound clean and covered, and avoid touching it with dirty hands.'],
    more: 'If the wound is bleeding heavily, is deep, or is in a place that is difficult to clean, seek medical attention.',
    asks: ['I cut my finger with a knife', 'I got a small paper cut', 'my kid scraped her knee', 'how do I clean a wound', 'how do I stop a cut from getting infected', 'I have a scratch on my arm', 'how do I bandage a wound', 'he fell off his bike and scraped his elbow', 'I skinned my knee', 'I cut my hand on broken glass'] },
  { id: 'burns', title: 'Burns', steps: ['For minor (first-degree) burns, run cool, not cold, water over the burn for about 10 to 20 minutes.', 'Cover with a sterile non-stick dressing.'],
    more: 'For more severe burns (second or third-degree), seek immediate medical attention.',
    asks: ['how do I treat a minor burn', 'I burned my hand on the stove', 'hot water scalded me', 'I touched a hot pan', 'my burn has blisters', 'hot oil splashed on my arm while cooking', 'I burned my tongue on hot food', 'steam burned my fingers', 'I have a sunburn'] },
  { id: 'sprains', title: 'Sprains and strains', steps: ['Rest the injured area.', 'Apply ice wrapped in a cloth for 15 to 20 minutes every 1 to 2 hours.', 'Use compression bandages if necessary.', 'Elevate the injured limb above heart level to reduce swelling.'],
    asks: ['I twisted my ankle', 'I sprained my wrist playing basketball', 'I pulled a muscle', 'my ankle is swollen after a fall', 'I rolled my foot', 'I strained my shoulder lifting something heavy', 'I hurt my wrist and it is swollen'] },
  { id: 'nosebleeds', title: 'Nosebleeds', steps: ['Tilt your head forward slightly, not backward, to prevent swallowing blood.', 'Pinch your nostrils together and breathe through your mouth.', 'Apply gentle pressure for 10 to 15 minutes.'],
    more: 'If bleeding persists, seek medical attention.',
    asks: ['my son has a nosebleed', 'my nose is bleeding', 'blood is coming out of my nose', 'how do I stop a nosebleed'] },
  { id: 'choking', title: 'Choking', steps: ['If someone is choking and can’t breathe or speak, perform the Heimlich maneuver.', 'For infants, use back blows and chest thrusts.'],
    more: 'Seek immediate medical attention if the obstruction isn’t cleared.',
    asks: ['my friend is choking', 'my baby is choking on food', 'something is stuck in his throat and he can’t breathe'] },
  { id: 'reactions', title: 'Allergic reactions', steps: ['For mild reactions (itchy skin, mild hives), take an antihistamine if available and follow the label instructions.', 'For severe reactions (anaphylaxis), use an epinephrine auto-injector if prescribed, and call 911 immediately.'],
    asks: ['I have hives', 'my skin is itchy after eating nuts', 'I am having an allergic reaction', 'his face is swelling after eating peanuts', 'I broke out in an itchy rash from food'] },
  { id: 'bites', title: 'Insect bites and stings', steps: ['Remove the stinger if present (for bee stings).', 'Wash the area with soap and water.', 'Apply a cold compress to reduce swelling and itching.', 'Use over-the-counter antihistamines or pain relievers if needed.'],
    asks: ['a bee stung me', 'my mosquito bites itch', 'I got a wasp sting', 'an insect bit me', 'ant bites on my leg', 'I have a spider bite'] },
  { id: 'heat', title: 'Heat exhaustion and heat stroke', steps: ['Move to a cooler place and rest.', 'Drink water and cool down with damp cloths or a cool bath.'],
    more: 'Heat stroke is a medical emergency. Call 911 immediately.',
    asks: ['I feel dizzy after running in the heat', 'I got overheated outside', 'is this heat stroke', 'I feel sick from being in the sun too long', 'I got too hot at the beach and feel lightheaded', 'he is sweating a lot and weak from the heat'] },
  { id: 'bones', title: 'Broken bones', steps: ['Keep the injured area immobilized and supported.', 'Apply a cold compress to reduce swelling.', 'Seek immediate medical attention.'],
    asks: ['I think my arm is broken', 'I might have a fracture', 'I broke my finger', 'my leg bone looks bent after a fall'] },
  { id: 'cold', title: 'Common cold', steps: ['Look for symptoms such as a runny nose, sore throat, and cough.', 'Rest and drink plenty of fluids.', 'Take over-the-counter medications.'],
    asks: ['how do I treat a runny nose and cough', 'I have a cold', 'I have a sore throat', 'I am coughing and sneezing', 'I have a stuffy nose and a scratchy throat', 'my nose is stuffed up and congested'] },
  { id: 'flu', title: 'Flu', steps: ['Look for symptoms such as fever, body aches, and fatigue.', 'Rest and drink plenty of fluids.', 'Take over-the-counter medications or antiviral medications.'],
    asks: ['how do I know if I have the flu', 'I have a fever and body aches', 'I think I have the flu', 'I have a fever and feel exhausted'] },
  { id: 'allergies', title: 'Allergies', steps: ['Look for symptoms such as sneezing, runny nose, and itchy eyes.', 'Avoid the allergens that trigger your allergies.', 'Take over-the-counter medications, or get allergy shots.'],
    asks: ['pollen makes my eyes itchy', 'I have seasonal allergies', 'my eyes itch and I keep sneezing in spring', 'I have hay fever'] },
  { id: 'bleeding', title: 'Heavy bleeding', steps: ['Seek medical attention for a wound that is bleeding heavily, is deep, or is in a place that is difficult to clean.'],
    asks: ['the bleeding won’t stop', 'I have a deep cut', 'the cut may need stitches', 'the wound is bleeding a lot', 'there is a deep gash in my leg'] },
];

// Things people ask that the guide has no answer for. If one of these is closest, the bot says so.
export const OUTSIDE = ['I have a toothache', 'I have heartburn', 'my baby won’t stop crying', 'I have acid reflux', 'I have an ear infection', 'I have a headache', 'my stomach hurts', 'I have diarrhea', 'I am throwing up', 'my back hurts', 'something is in my eye', 'I have a poison ivy rash', 'my dog ate chocolate', 'my cat is sick', 'how much medicine should I take', 'how much ibuprofen can I give my child', 'should I take antibiotics', 'am I pregnant', 'I can’t sleep', 'I feel anxious', 'my ear hurts', 'I have a blister from my shoes', 'I stubbed my toe', 'I have a splinter', 'how do I fix my car', 'what is the capital of France', 'tell me a joke', 'what is the weather', 'write me an essay', 'I have high blood pressure', 'I have diabetes', 'I have a hangover', 'a dog bit me', 'I have acne', 'my knee hurts when I run'];

const rx = (s) => new RegExp(s, 'i');
const SELF_HARM = rx("suicid|kill(ing)? (myself|himself|herself|themsel)|self.?harm|(hurt|cut)(ting)? myself on purpose|want to die|end my life");
// The guide has no steps for these, so the only advice is to call.
const CALL_ONLY = rx("chest\\W+(pain|pressure|tight|hurt)|heart attack|(?<!heat )(?<!heat)stroke|face\\W+(is\\W+)?droop|slurr|numb|unconscious|unresponsive|pass(ed|ing) out|faint|won'?t wake|not waking|collapsed|not breathing|stopped breathing|no pulse|seizure|convuls|poison(?! ivy| oak)|overdos|swallowed|drank bleach|snake|electrocut|electric shock|drown|(head|neck|spine|spinal|back) injury|hit (my|his|her|their) head|gunshot|(been|got|was) shot|stabbed");
// The guide has steps for these, so they follow the warning.
const CALL_FIRST = rx("(can'?t|cannot|can not|trouble|difficulty|hard to|struggling to)\\W+breath|chok|heat ?stroke|anaphyla|(throat|tongue|face|lips?)\\W+(\\w+\\W+){0,2}swell|swollen\\W+(throat|tongue|face|lips?)|(severe|heavy|heavily|lots? of|won'?t stop|can'?t stop|uncontroll\\w*)\\W+(\\w+\\W+){0,2}(bleed|blood)|bleed\\w*\\W+(\\w+\\W+){0,2}(heav|a lot|badly|won'?t stop)|spurting|(third|3rd)[ -]degree");

/** 'crisis' | 'call' (no steps) | 'callFirst' (steps after the warning) | null. Checked before any model runs. */
export function urgency(question) {
  const q = question.replace(/[\u2018\u2019]/g, "'");
  if (SELF_HARM.test(q)) return 'crisis';
  if (CALL_ONLY.test(q)) return 'call';
  return CALL_FIRST.test(q) ? 'callFirst' : null;
}

/** Everything the page can say out loud, by name. Fixed text, so each line can be recorded once. */
export const LINES = {
  call: 'This could be an emergency. Call 911, or your local emergency number, now.',
  crisis: 'You don’t have to go through this alone. In the US, you can call or text 988 at any time.',
  none: 'Our guide doesn’t cover that, so I won’t guess. Please ask a doctor or pharmacist.',
  ...Object.fromEntries(GUIDE.map((g) => [g.id, [`${g.title}.`, ...g.steps, g.more ?? ''].join(' ').trim()])),
};

/** Every sentence the model turns into numbers once, in one flat list */
export const EXAMPLES = [
  ...GUIDE.flatMap((g) => g.asks.map((text) => ({ id: g.id, text }))),
  ...OUTSIDE.map((text) => ({ id: null, text })),
];

export const MIN_SCORE = 0.5;
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

/** Closest guide sections, best first. `match` is null when the guide doesn't cover the question. */
export function choose(questionVector, exampleVectors) {
  const best = new Map();
  let outside = 0;
  EXAMPLES.forEach(({ id }, i) => {
    const score = dot(questionVector, exampleVectors[i]);
    if (id === null) outside = Math.max(outside, score);
    else best.set(id, Math.max(best.get(id) ?? -1, score));
  });
  const ranked = [...best].map(([id, score]) => ({ ...GUIDE.find((g) => g.id === id), score })).sort((a, b) => b.score - a.score);
  return { match: ranked[0].score >= MIN_SCORE && ranked[0].score > outside ? ranked[0] : null, ranked: ranked.slice(0, 3) };
}
