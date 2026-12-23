// Trial search and matching against the live ClinicalTrials.gov API. No page code in here, so tests can run it.

const API = 'https://clinicaltrials.gov/api/v2/studies';
const FIELDS = 'NCTId,BriefTitle,Condition,Phase,LeadSponsorName,EligibilityCriteria,Sex,MinimumAge,MaximumAge,LocationFacility,LocationCity,LocationState,LocationCountry,LocationStatus,LocationContactPhone,LocationContactPhoneExt,CentralContactPhone,CentralContactPhoneExt,InterventionType,InterventionName,DesignPrimaryPurpose';
export const LIMIT = 300;

const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** 'Austin, tx' -> { city: 'Austin', region: 'Texas' } */
export function readPlace(text) {
  const [city = '', region = ''] = String(text ?? '').split(',').map((s) => s.trim());
  return { city, region: STATES[region.toUpperCase()] ?? region };
}

/** 'Type II diabetes' and 'type 2 diabetes' should find the same studies */
export const plainName = (s) => s.trim().replace(/\btype (i{1,2})\b/gi, (_, n) => `type ${n.length}`);

/** Pull the details out of one spoken or typed sentence. Anything it can't find is left out. */
export function readSentence(sentence) {
  const s = sentence.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
  const out = {};
  const age = s.match(/\b(\d{1,3})[\s-]*(?:years?|yrs?|y\/?o)\b/i) ?? s.match(/\b(?:i'?m|i am|aged?|is|she's|he's)\s+(\d{1,3})\b(?!\s*(?:months?|weeks?|days?|miles?))/i);
  if (age && +age[1] <= 120) out.age = +age[1];
  if (/\b(female|woman|girl|lady|mother|mom|daughter|wife|sister|grandmother|grandma|she|her)\b/i.test(s)) out.sex = 'FEMALE';
  else if (/\b(male|man|boy|guy|father|dad|son|husband|brother|grandfather|grandpa|he|his)\b/i.test(s)) out.sex = 'MALE';
  const stop = String.raw`(?=\s+(?:in|near|around|from|living|looking|who|and (?:i|i'm|live|lives|she|he|is|am))\b|[.,;?!]|$)`;
  const condition = s.match(new RegExp(String.raw`\b(?:diagnosed with|suffer(?:s|ing)? from|living with|with|have|has|had|got)\s+(?:an? |the |some )?(.+?)${stop}`, 'i'));
  if (condition) out.condition = plainName(condition[1]);
  const place = s.match(/\b(?:in|near|around|from)\s+((?:[A-Z][\w.'-]*)(?:\s+(?:de|of|[A-Z][\w.'-]*))*(?:,\s*[A-Z][\w.]*(?:\s+[A-Z][\w.]*)*)?)/);
  if (place) out.place = place[1].replace(/[.]+$/, '');
  return out;
}

const UNITS = { year: 1, month: 1 / 12, week: 1 / 52, day: 1 / 365, hour: 0, minute: 0 };
export function years(text) {
  const m = /^\s*(\d+)\s*([a-z]+?)s?\s*$/i.exec(text ?? '');
  return m && m[2].toLowerCase() in UNITS ? m[1] * UNITS[m[2].toLowerCase()] : null;
}

/** Age is in whole years, so someone aged 0 can still meet a '6 Months' minimum */
export const ageOk = (t, age) => {
  const low = years(t.minAge), high = years(t.maxAge);
  return age == null || ((low === null || low < age + 1) && (high === null || age <= high));
};
export const sexOk = (t, sex) => !sex || !['MALE', 'FEMALE'].includes(t.sex) || t.sex === sex;

/** False when the title says the study is for people without the condition */
export function titleOk(t, condition) {
  const title = norm(t.title), c = norm(condition);
  if (!c || /\bwith (or|and) without\b/.test(title)) return true;
  return !new RegExp(`\\b(?:without|do not have|non) (?:\\w+ ){0,2}${c}\\b`).test(title);
}

const SAME = { ii: '2', i: '1', type2: '2', type1: '1', t2dm: '2', t1dm: '1', tumour: 'cancer', tumor: 'cancer', carcinoma: 'cancer', neoplasm: 'cancer', neoplasms: 'cancer', diabetic: 'diabetes' };
const words = (s) => norm(s).split(' ').filter((w) => w && !['type', 'of', 'the', 'disease', 'disorder', 'syndrome'].includes(w)).map((w) => SAME[w] ?? w);

/** Share of the person's words found in one of the study's own listed conditions, 0 to 1 */
export function closeness(t, condition) {
  const want = words(condition);
  if (!want.length) return 0;
  return Math.max(0, ...[...t.conditions, t.title].map((c) => { const has = new Set(words(c)); return want.filter((w) => has.has(w)).length / want.length; }));
}

const open = (s) => !s.status || s.status === 'RECRUITING';
export function nearSite(t, place) {
  const { city, region } = readPlace(place), c = norm(city), r = norm(region);
  if (!c) return null;
  const sites = t.sites.filter(open);
  const there = (s) => !r || norm(s.state) === r || norm(s.country) === r;
  return sites.find((s) => norm(s.city) === c && there(s)) ?? sites.find((s) => !r && (norm(s.state) === norm(STATES[city.toUpperCase()] ?? city) || norm(s.country) === c)) ?? null;
}

export const phases = (t) => t.phases.filter((p) => p !== 'NA').map((p) => p.replace('EARLY_PHASE1', 'Early 1').replace('PHASE', ''));

const KINDS = { DRUG: 'drug', DEVICE: 'device', BIOLOGICAL: 'biologic', PROCEDURE: 'procedure', RADIATION: 'radiation', BEHAVIORAL: 'behavior program', GENETIC: 'genetic treatment', DIETARY_SUPPLEMENT: 'supplement', COMBINATION_PRODUCT: 'combination', DIAGNOSTIC_TEST: 'test' };
const GOALS = { TREATMENT: 'Treatment', PREVENTION: 'Prevention', DIAGNOSTIC: 'Diagnosis', SCREENING: 'Screening', SUPPORTIVE_CARE: 'Supportive care', HEALTH_SERVICES_RESEARCH: 'Better care' };

/** The number to call about a study: the nearby site's own line first, then the main one */
export function phoneFor(t) {
  const c = [...(t.near?.contacts ?? []), ...t.contacts].find((x) => x.phone);
  if (!c) return null;
  const ext = c.phoneExt ? String(c.phoneExt) : '';
  return { text: c.phone + (ext && ` ext. ${ext}`), href: `tel:${c.phone.replace(/[^\d+]/g, '')}${ext && `;ext=${ext.replace(/\D/g, '')}`}` };
}

export function summarize(study) {
  const p = study.protocolSection ?? {}, e = p.eligibilityModule ?? {}, given = p.armsInterventionsModule?.interventions ?? [];
  return {
    id: p.identificationModule?.nctId ?? '', title: p.identificationModule?.briefTitle ?? '',
    sponsor: p.sponsorCollaboratorsModule?.leadSponsor?.name ?? '', conditions: p.conditionsModule?.conditions ?? [],
    phases: p.designModule?.phases ?? [], criteria: e.eligibilityCriteria ?? '', sex: e.sex ?? 'ALL', minAge: e.minimumAge ?? null, maxAge: e.maximumAge ?? null,
    sites: p.contactsLocationsModule?.locations ?? [], contacts: p.contactsLocationsModule?.centralContacts ?? [],
    goal: GOALS[p.designModule?.designInfo?.primaryPurpose] ?? '',
    tests: given.filter((i) => !/^(?:matching |matched |inactive )*(?:placebo|sham)\b/i.test(i.name)).map((i) => ({ type: KINDS[i.type] ?? '', name: i.name })).filter((x, i, all) => all.findIndex((y) => y.name === x.name) === i),
    placebo: given.some((i) => /\b(?:placebo|sham)\b/i.test(i.name)),
  };
}

/** Drop studies this person's age or sex rules out, then put open local sites and closest conditions first */
export function rank(trials, person) {
  return trials
    .filter((t) => ageOk(t, person.age) && sexOk(t, person.sex) && titleOk(t, person.condition))
    .map((t) => ({ ...t, near: nearSite(t, person.place), close: closeness(t, person.condition) }))
    .sort((a, b) => !!b.near - !!a.near || b.close - a.close || a.conditions.length - b.conditions.length);
}

const cache = new Map(); // in memory only, so nobody's search is left on a shared computer
async function get(params, signal) {
  const url = `${API}?${new URLSearchParams({ 'filter.overallStatus': 'RECRUITING', countTotal: 'true', ...params })}`;
  if (cache.has(url)) return cache.get(url);
  const response = await fetch(url, { signal: AbortSignal.any ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : signal });
  if (!response.ok) throw new Error(`ClinicalTrials.gov answered ${response.status}`);
  const data = await response.json();
  cache.set(url, data);
  return data;
}

/** Live numbers for each step, and the ranked studies. Age and sex are only used here, never sent. */
export async function search(person, signal) {
  const cond = { 'query.cond': person.condition };
  const { city, region } = readPlace(person.place);
  const [all, about, here] = await Promise.all([
    get({ pageSize: 1, fields: 'NCTId' }, signal),
    get({ ...cond, pageSize: 1, fields: 'NCTId' }, signal),
    get({ ...cond, ...(city && { 'query.locn': [STATES[city.toUpperCase()] ?? city, region].filter(Boolean).join(', ') }), pageSize: LIMIT, fields: FIELDS }, signal),
  ]);
  const found = here.studies.map(summarize);
  const matches = rank(found, person);
  return { counts: [all.totalCount, about.totalCount, here.totalCount, matches.length], checked: found.length, matches };
}
