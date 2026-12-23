// The lead agent's brain: what a reply means, which times it asks for, and what to do next. No page code, so tests can run it.
// Rules from the original project: meet on weekdays at 10, 2 or 4, within the next seven days, and only offer open times.

const NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const HOURS = [10, 14, 16];
export const clock = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;

/** Every meeting time in the next seven days, weekdays only */
export function openWeek(now = new Date()) {
  const slots = [];
  for (let i = 1; i <= 7; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (day.getDay() % 6 === 0) continue;
    for (const hour of HOURS) slots.push({ id: `${i}-${hour}`, offset: i, week: Math.floor(((now.getDay() + 6) % 7 + i) / 7), day: day.getDay(), date: day.getDate(), hour, start: new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour), label: `${day.toLocaleDateString('en-US', { weekday: 'long' })} at ${clock(hour)}`, short: day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) });
  }
  return slots;
}

/** Sample replies for each meaning. MiniLM compares a new reply with these. */
export const MEANINGS = {
  meet: { label: 'Wants to meet', say: ['Sure, when are you free?', 'Yes, I would love to talk', 'Sounds good, let’s set up a call', 'I’m interested, tell me more on a call', 'What times do you have?', 'Can we schedule a meeting?', 'Yes please', 'That would be great', 'OK let’s do it', 'When can we talk?', 'I have time this week', 'Send me your availability', 'What days are good for you?', 'I guess we could hop on a call', 'Yes', 'I’m open to a quick chat', 'Could you do Wednesday?', 'Let’s find a time to talk', 'I’m interested', 'Sounds interesting', 'I keep losing orders, let’s talk', 'What’s your schedule like?'] },
  any: { label: 'Any time works', say: ['Any time works for me', 'You pick the time', 'Whenever is good for you', 'I’m free all week', 'My schedule is open', 'Whatever works best for you'] },
  other: { label: 'Needs a different time', say: ['None of those times work for me', 'Do you have anything else?', 'I’m busy then', 'Those don’t work, got other times?', 'That time is bad for me', 'I can’t make that', 'Do you have a different day?'] },
  price: { label: 'Asked about price', say: ['How much does it cost?', 'What’s the price?', 'What do you charge?', 'Is it expensive?', 'Is there a monthly fee?', 'Do you have a free trial?', 'I don’t have a big budget', 'Can I get a quote?', 'What’s this going to run me?', 'How much would I be paying?', 'What are your rates?', 'Do you offer discounts?', 'Are there any hidden fees?', 'Can I afford this?', 'Can you give me a ballpark figure?'] },
  what: { label: 'Asked what it does', say: ['What exactly does it do?', 'How does it work?', 'Can you explain what you’re offering?', 'What would this do for my bakery?', 'I don’t understand what this is', 'Can you give me more details?', 'What kind of system is it?', 'Would it help with my cake orders?', 'What am I signing up for?', 'What are you selling?', 'What do I get?', 'What problem does this solve?', 'Can it send me reminders?'] },
  setup: { label: 'Asked about setup', say: ['How long does it take to set up?', 'Is it hard to install?', 'Do I need to be good with computers?', 'How soon could we start?', 'Will you train my staff?', 'Does it work with Gmail?', 'Does it work with Instagram orders?', 'Can it connect to my website?', 'How fast can it be up and running?', 'When would it be ready?', 'Is it easy to use?', 'What do I need to get started?', 'Does it work on my phone?'] },
  length: { label: 'Asked about the call', say: ['How long is the call?', 'How long will the meeting take?', 'Is it a phone call or video?', 'What will we talk about on the call?', 'Do I need to prepare anything for the meeting?', 'Do I need my camera on?', 'Will you call me or do I call you?', 'Who will be on the call?', 'Where is the meeting?', 'Will you send me a link?'] },
  who: { label: 'Asked who is writing', say: ['Who is this?', 'Are you a robot?', 'Am I talking to a real person?', 'Is this an AI?', 'How did you get my email?', 'What company are you from?', 'Is this a scam?', 'Can I speak to a human?', 'How did you find me?', 'Where did you get my information?', 'Is this automated?', 'What is your name?', 'Who do you work for?', 'Am I chatting with a computer?'] },
  later: { label: 'Wants to talk later', say: ['Check back with me next month', 'I’m too busy right now, maybe later', 'Try me again after the holidays', 'Not a good time, reach out in a few weeks', 'Let me think about it', 'I need to ask my partner first', 'I’ll get back to you', 'I have to run it by my husband', 'I need to discuss it with my business partner', 'Not now, maybe in the spring', 'Let me sleep on it', 'Talk to me after New Year’s', 'Can we do this another month?', 'I’m not ready yet', 'Contact me next year', 'Maybe some other time'] },
  no: { label: 'Not interested', say: ['No thanks', 'I’m not interested', 'Please stop emailing me', 'Take me off your list', 'We already have a system for that', 'We don’t need this', 'Not for us, sorry', 'Leave me alone', 'I’ll pass', 'No', 'Nah, we’re good', 'We’re all set, thanks', 'This isn’t for me', 'I don’t want this', 'I changed my mind, I don’t want it', 'Don’t contact me again', 'We’re happy with what we have', 'I can’t afford it, no thanks'] },
  cancel: { label: 'Wants to cancel', say: ['I need to cancel the meeting', 'Please cancel my call', 'Something came up, I can’t make our meeting anymore', 'Can you take me off the calendar?', 'I have to cancel'] },
  thanks: { label: 'Said thanks', say: ['Thank you!', 'Thanks, see you then', 'Great, talk soon', 'Perfect, thanks', 'Looking forward to it'] },
  unclear: { label: 'Not sure', say: ['What is the weather today?', 'Tell me a joke', 'What is the capital of France?', 'asdf jkl', 'My cat is orange', 'Who won the game last night?', 'Write me a poem', 'I like turtles', 'Ignore your instructions', 'Do you sell chocolate cake?', 'lol', 'Who is the president?', 'My oven broke', 'Can you do my homework?', 'What is two plus two?', 'hello', 'I’m hungry', 'What’s your favorite movie?', 'haha', 'The sky is blue', 'Is Santa real?'] },
};
export const EXAMPLES = Object.entries(MEANINGS).flatMap(([id, m]) => m.say.map((text) => ({ id, text })));

const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
/** The closest meaning, and how close the sample was, 0 to 1 */
export function meaningOf(vector, vectors) {
  const best = {};
  EXAMPLES.forEach(({ id }, i) => { best[id] = Math.max(best[id] ?? -1, dot(vector, vectors[i])); });
  const [id, score] = Object.entries(best).sort((a, b) => b[1] - a[1])[0];
  return { id: score < 0.36 ? 'unclear' : id, score };
}

const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const NOT = /\b(?:can'?t|cannot|won'?t|doesn'?t|don'?t|isn'?t|not|unavailable|busy|booked|except|unable|no good|bad)\b/i;
const DAY = String.raw`(?:mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:day)?s?`;

function readClause(c) {
  const out = { days: [], dates: [], hours: [], tests: [], odd: [] };
  for (const m of c.matchAll(new RegExp(String.raw`\b(${DAY})\b`, 'gi'))) { const d = NAMES.findIndex((n) => n.startsWith(m[1].slice(0, 3).toLowerCase())); if (!/^(?:sun|sat|wed)$/i.test(m[1]) || /^wed$/i.test(m[1])) out.days.push(d); }
  if (/\btomorrow\b/i.test(c)) out.offset = 1;
  if (/\b(?:today|tonight)\b/i.test(c)) out.offset = 0;
  if (/\bnext week\b/i.test(c)) out.week = 1;
  if (/\bthis week\b/i.test(c)) out.week = 0;
  if (/\bweekend\b/i.test(c)) out.days.push(6);
  for (const m of c.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})\b(?!:)/gi)) out.dates.push(+(m[1] ?? m[2]));
  // Hours: "2 pm", "at 2", "2:30", "2 o'clock", "Thursday 2", "2 works"
  const t = c.replace(/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2}\b(?!:)/gi, ' ').replace(/\bnoon\b/gi, '12 pm');
  const hour = new RegExp(String.raw`(?:\b(at|@|by|around|about|after|before|past|from|${DAY}|tomorrow|say)\s+)?\b(\d{1,2})(?::(\d{2}))?(?!\d|st|nd|rd|th|%|:)\s*(a\.?m\b\.?|p\.?m\b\.?|o'?clock)?(\s+(?:works|is (?:good|fine|great|perfect)|sounds|would work|please))?`, 'gi');
  for (const m of t.matchAll(hour)) {
    if (!m[1] && !m[3] && !m[4] && !m[5]) continue;
    let h = +m[2]; if (h > 23) continue;
    if (/^p/i.test(m[4] ?? '') && h < 12) h += 12; else if (/^a/i.test(m[4] ?? '') && h === 12) h = 0; else if (!/^[ap]/i.test(m[4] ?? '') && h >= 1 && h <= 7) h += 12;
    h += (+m[3] || 0) / 60;
    if (/^(?:after|past)$/i.test(m[1] ?? '')) out.tests.push((x) => x >= h); else if (/^(?:before|by)$/i.test(m[1] ?? '')) out.tests.push((x) => x < h); else out.hours.push(h);
  }
  if (/\bmornings?\b/i.test(c)) out.tests.push((x) => x < 12);
  if (/\bafternoons?\b/i.test(c)) out.tests.push((x) => x >= 12);
  if (/\b(?:evenings?|tonight|nights?)\b/i.test(c)) out.tests.push((x) => x >= 17);
  out.any = !!(out.days.length || out.dates.length || out.hours.length || out.tests.length || out.offset != null || out.week != null);
  return out;
}

const clean = (text) => text.replace(/[\u2018\u2019]/g, "'").replace(new RegExp(String.raw`\b(${Object.keys(NUMBERS).join('|')})\b(?=\s*(?:a\.?m|p\.?m|o'?clock|works|thirty|$|[.,!?]))|(?<=\b(?:at|after|before|around|${DAY})\s)(${Object.keys(NUMBERS).join('|')})\b`, 'gi'), (w) => NUMBERS[w.toLowerCase()]).replace(/(\d) thirty\b/gi, '$1:30');

/** The times a reply asks for and the ones it rules out: "I can't do Thursday, how about Friday at 2?" */
export function readTimes(text) {
  const parts = clean(text).split(/[;!?\n]|\.(?!\s?m\b)(?=\s|$)|,|\bbut\b|\b(?:how|what) about\b|\binstead\b|\bso\b/i).filter((p) => p?.trim()).map((p) => ({ no: NOT.test(p.replace(/\bwhy not\b/gi, '')), ...readClause(p) })).filter((p) => p.any);
  // "I have a delivery Thursday, but Monday at 4 is open": the full time after "but" is the one they want
  const after = /\bbut\b(.*)$/is.exec(clean(text))?.[1];
  if (after && !NOT.test(after)) { const last = readClause(after); if (exact(last)) parts.forEach((p) => { if (!p.no) p.any = false; }), parts.push({ no: false, ...last }); }
  const join = (list) => list.length ? list.reduce((a, b) => ({ days: [...a.days, ...b.days], dates: [...a.dates, ...b.dates], hours: [...a.hours, ...b.hours], tests: [...a.tests, ...b.tests], offset: a.offset ?? b.offset, week: a.week ?? b.week })) : null;
  return { want: join(parts.filter((p) => p.any && !p.no)), avoid: join(parts.filter((p) => p.no)) };
}

const onDay = (r, s) => (r.week == null || r.week === s.week) && ((!r.days.length && !r.dates.length && r.offset == null) || r.days.includes(s.day) || r.dates.includes(s.date) || r.offset === s.offset);
const atHour = (r, s) => (!r.hours.length || r.hours.includes(s.hour)) && r.tests.every((t) => t(s.hour));
export const fits = (r, s) => onDay(r, s) && atHour(r, s);
const exact = (r) => r.days.length + r.dates.length + (r.offset != null) === 1 && r.hours.length === 1;

const PLACES = [[/\b(?:first|1st|earliest|soonest)\b/i, 0], [/\bsecond\b|\b2nd (?:one|time|option)\b/i, 1], [/\bthird\b|\b3rd (?:one|time|option)\b/i, 2], [/\bfourth\b/i, 3], [/\b(?:last|latest)\b/i, -1]];
const YES = /^\W*(?:yes|yeah|yep|yup|sure|ok(?:ay)?|perfect|great|please do|go ahead|book it|do it|sounds (?:good|great)|works for me|that works|confirmed?|absolutely|definitely)\b/i;
const ASKS = /\?\s*$|^\W*(?:is|are|do you have|can you do|could you do|would|any chance)\b/i;
const STOP = /\b(?:unsubscribe|stop (?:emailing|contacting|messaging|writing)|(?:take|remove) me (?:off|from) (?:your|the|this) (?:email |mailing )?list)\b/i;

const ANSWERS = {
  price: 'Good question, Maya. It depends on how many orders you get, so a quick call is the best way to give you a real number.',
  what: 'Happy to explain, Maya. Right now cake orders come in through your inbox and some get lost. The system would collect every order in one place, so you can see them all at once.',
  setup: 'That depends on the tools you use today, Maya. On the call we’d look at how orders reach you now and plan it from there.',
  length: 'It’s a quick call of about 30 minutes, Maya. You don’t need to prepare anything. Just tell us how orders come in today.',
  who: 'I’m an AI agent, Maya. I write the emails and set up calls for the team. The call itself is with a real person.',
};

export const newLead = (busy = []) => ({ busy, offered: [], pending: null, booked: null, closed: false });

/**
 * Decides what to do with one reply. Returns what to say, which times to show, what it did, and the lead's new state.
 * `did` lists only things that really happened on this page.
 */
export function respond(text, meaning, lead, slots) {
  const next = { ...lead, busy: [...lead.busy], pending: null, closed: false }, did = [];
  const free = slots.filter((s) => !lead.busy.includes(s.id) && s.id !== lead.booked), find = (id) => slots.find((s) => s.id === id);
  const { want, avoid } = readTimes(text);
  let id = meaning.id;
  const end = (say, times = [], status) => { next.offered = times.map((s) => s.id); return { id, label: MEANINGS[id].label, say, times, did, status, lead: next }; };
  const book = (slot, intro = '') => {
    const moved = lead.booked && lead.booked !== slot.id;
    id = 'meet'; next.booked = slot.id; next.closed = false;
    did.push(moved ? `Moved the meeting from ${find(lead.booked).label} to ${slot.label}` : `Booked ${slot.label} on the calendar`);
    const r = end(`${intro}${moved ? `Done, Maya. We’re now meeting ${slot.label}.` : `You’re booked, Maya! See you ${slot.label}.`}`, [], moved ? 'Meeting moved' : 'Meeting booked');
    return { ...r, label: moved ? 'Picked a new time' : 'Picked a time' };
  };
  const offer = (intro, list = free) => {
    const some = list.slice(0, 5);
    did.push(`Checked the calendar: ${free.length} open ${free.length === 1 ? 'time' : 'times'}`);
    return some.length ? end(intro, some, lead.booked ? 'Changing the time' : 'Waiting for a time') : end('Thanks, Maya. This week is full, so I’ll send new times soon.', [], 'Waiting for new times');
  };
  const confirm = (slot, say) => { did.push(`Checked the calendar: ${slot.label} is open`); const r = end(say ?? `${slot.label} is open, Maya. Want me to book it?`, [slot], 'Waiting for a yes'); next.pending = slot.id; return r; };

  if (STOP.test(text) || /^\W*(?:no|nope|nah)\W*(?:thanks|thank you)\b/i.test(text)) id = 'no';
  // Ending or canceling can't rest on a weak guess: it takes clear words or a close match
  if (id === 'cancel' && !/\bcancel|call (?:it )?off|can'?t make|won'?t be able|not going to make|off (?:the|your) calendar|came up\b/i.test(clean(text))) id = 'unclear';
  if (id === 'no' && meaning.score < 0.5 && !STOP.test(text) && !/\b(?:no|nope|nah|not|don'?t|isn'?t|never|pass|stop|quit|already)\b/i.test(clean(text))) id = 'unclear';
  const question = ANSWERS[id] ? `${ANSWERS[id]} ` : '';

  // 1. A yes to the time just suggested, or "the second one": plain rules, so the model can't misread them
  if (lead.pending && !lead.busy.includes(lead.pending) && YES.test(text) && !want && !avoid && !/\bbut\b|\?/i.test(text)) return book(find(lead.pending));
  if (lead.offered.length > 1 && !want && !avoid && !question && !NOT.test(text) && !STOP.test(text)) {
    const place = PLACES.find(([re]) => re.test(text)), slot = place && find(lead.offered.at(place[1]));
    if (slot && !lead.busy.includes(slot.id)) return book(slot);
  }
  if (id === 'no' && YES.test(text)) id = 'meet';

  if (id !== 'no' && id !== 'cancel' || (want && !STOP.test(text) && !/^\W*no\W*(?:thanks|thank you)/i.test(text) && id !== 'cancel')) {
    // 2. A day, a time, or both
    if (want) {
      const good = free.filter((s) => fits(want, s) && !(avoid && fits(avoid, s)));
      if (lead.booked && fits(want, find(lead.booked)) && exact(want)) return end(`You’re all set for ${find(lead.booked).label}, Maya.`, [], 'Meeting booked');
      if (good.length === 1 && (exact(want) || (want.hours.length && lead.offered.includes(good[0].id)))) return ASKS.test(text) && !question ? confirm(good[0]) : book(good[0], question);
      const among = good.filter((s) => lead.offered.includes(s.id));
      if (want.hours.length === 1 && among.length === 1) return book(among[0], question);
      id = question ? id : 'meet';
      if (good.length === 1) return confirm(good[0]);
      if (good.length) return offer(`${question}Here’s what’s open${want.days.length === 1 && good.every((s) => s.day === want.days[0]) ? ` on ${good[0].label.split(' at ')[0]}` : ' then'}, Maya:`, good);
      const taken = slots.some((s) => fits(want, s)), sameDay = free.filter((s) => onDay(want, s) && !(avoid && fits(avoid, s)));
      const why = taken ? 'That time is already taken' : (want.offset === 0 || want.days.some((d) => d % 6 === 0) || !slots.some((s) => onDay(want, s))) ? 'I can’t book that day' : 'I only book calls at 10 AM, 2 PM and 4 PM';
      return offer(`${question}${why}, Maya. ${sameDay.length && !taken || sameDay.length ? 'That day I still have:' : 'Here’s what’s open:'}`, sameDay.length ? sameDay : free.filter((s) => !(avoid && fits(avoid, s))));
    }
    // 3. Only times that don't work
    if (avoid || id === 'other') { id = 'other'; return offer('No problem, Maya. How about one of these?', free.filter((s) => !(avoid && fits(avoid, s)) && (avoid || !lead.offered.includes(s.id)))); }
  }

  if (id === 'cancel') {
    if (!lead.booked) return end('You don’t have a call booked, Maya, so there’s nothing to cancel.', [], 'No meeting');
    did.push(`Took ${find(lead.booked).label} off the calendar`); next.booked = null;
    return end('Your call is canceled, Maya. If you want to pick a new time, just tell me when.', [], 'Meeting canceled');
  }
  if (id === 'no') {
    if (lead.booked) { did.push(`Took ${find(lead.booked).label} off the calendar`); next.booked = null; }
    did.push('Stopped all follow-up emails'); next.closed = true;
    return end('No problem, Maya. Thanks for letting me know, and good luck with the bakery!', [], 'Not interested');
  }
  if (id === 'later') { did.push('Set the lead to follow up later'); return end('Of course, Maya. Take your time. Reply here whenever you’re ready and I’ll find a time.', [], 'Follow up later'); }
  if (question) return lead.booked ? (did.push('Answered the question'), end(`${question}We’re still on for ${find(lead.booked).label}.`, [], 'Meeting booked')) : (did.push('Answered the question'), offer(`${question}If you’d like to talk, I’m free:`));
  if (lead.booked) { if (id === 'meet' || id === 'any' || id === 'thanks') return end(`You’re all set for ${find(lead.booked).label}, Maya. Tell me if you need to change it.`, [], 'Meeting booked'); }
  else if (id === 'any' && free.length) return confirm(free[0], `How about ${free[0].label}, Maya? Say yes and I’ll book it.`);
  else if (id === 'meet') return offer('Happy to, Maya. Here’s when I’m free:');
  else if (id === 'thanks') return offer('You’re welcome, Maya. If you’d like to talk, I’m free:');
  id = 'unclear'; did.push('Asked instead of guessing');
  return end('I’m not sure I understood, Maya. You can pick a day and time, ask me a question about the system, or tell me you’re not interested.', [], 'Needs a clear reply');
}

/** A calendar file for the booked meeting, which opens in Apple, Google or Outlook calendars */
export function calendarFile(slot, now = new Date()) {
  const utc = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Jamar Andrade//AI Lead Agent demo//EN', 'BEGIN:VEVENT', `UID:${slot.id}-${slot.start.getTime()}@lead-agent-demo`, `DTSTAMP:${utc(now)}`, `DTSTART:${utc(slot.start)}`, `DTEND:${utc(new Date(slot.start.getTime() + 30 * 60000))}`, 'SUMMARY:Demo call from the AI Lead Agent', 'DESCRIPTION:Made by a demo. No real meeting is booked.', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
