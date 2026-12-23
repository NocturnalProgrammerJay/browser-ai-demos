// The scoring rules from our 2022 server code, kept the same. No page code here, so it can be tested.
const GRADES = ['Not relevant', 'Relevant', 'Highly relevant'];
const grade = (id, ask, hint) => ({ id, ask, hint, options: GRADES });

// The original asked three things twice. Here each is asked once, and counts twice where it used to.
export const SECTIONS = [
  { name: 'Background', asks: [
    { id: 'position', ask: 'Academic position', options: ['None', 'Assistant professor', 'Associate professor', 'Full professor'] },
    { id: 'degree', ask: 'Highest degree', options: ['Bachelor’s', 'Specialist', 'Master’s', 'PhD', 'Higher doctorate'] },
    grade('field', 'Field of the degree', 'Does it fit teaching engineering?'),
  ] },
  { name: 'Teaching', asks: [
    grade('years', 'Years of teaching'),
    { id: 'courses', ask: 'Recent courses for engineering students', hint: 'In the last 5 years', options: ['No', 'Some', 'Yes'] },
    grade('elsewhere', 'Teaching at other universities', 'In the last 5 years'),
    grade('councils', 'Teaching or science committees'),
  ] },
  { name: 'Growth', asks: [
    grade('training', 'Training courses', 'In the last 5 years'),
    grade('talks', 'Conferences and talks', 'In the last 5 years'),
    grade('industry', 'Time in industry or research', 'In the last 5 years'),
    grade('member', 'Professional memberships'),
  ] },
  { name: 'Research', asks: [
    grade('research', 'Published research'),
    grade('awards', 'Awards and scholarships'),
    grade('motive', 'Reason for applying'),
  ] },
  { name: 'Skills', asks: [
    grade('methods', 'New teaching methods'), grade('engage', 'Holding students’ interest'), grade('interactive', 'Interactive lessons'),
    grade('psychology', 'Communication'), grade('projects', 'Project-based learning'), grade('design', 'Course design'),
    grade('assess', 'Tests and feedback'), grade('digital', 'Online teaching'), grade('systems', 'Systems thinking'),
    grade('partners', 'Working with employers'), grade('green', 'Sustainable development'), grade('lifelong', 'Lifelong learning'),
  ] },
  { name: 'Certificates', asks: [
    { id: 'certified', ask: 'Certified teaching skills', hint: 'From an accredited training program', options: ['Fewer than 3', '3 or more', '8 or more', 'All 14'] },
  ] },
];
export const ASKS = SECTIONS.flatMap((s) => s.asks);

const SKILLS = SECTIONS[4].asks.map((a) => a.id);
const DEGREE = [1, 2, 2, 3, 4];
// One row per certificate answer. Each row runs through portfolio, then position, then degree.
const LEVELS = [
  '000000000001000000010012000100120123',
  '000000000002000000020023000200230234',
  '111111121123111211231234112322342345',
  '222222233334333333343345123423453456',
];
const band = (sum, low, high) => (sum < low ? 0 : sum > high ? 2 : 1);

export function portfolio(experience, skills, awards) {
  if (skills === 0 && (awards === 0 || (experience === 0 && awards === 1))) return 0;
  if (awards === 2 && (skills === 2 || experience === 2 || (skills === 1 && experience > 0))) return 2;
  if (awards === 1 && skills === 2 && experience > 0) return 2;
  return 1;
}
export const level = (f) => Number(LEVELS[f.certified][12 * f.portfolio + 4 * f.position + f.degree - 1]);

/** What counts, from a full set of answers. Every answer is the number of the option picked. */
export function score(a) {
  const experience = a.years + a.courses + a.councils + a.elsewhere + a.industry + a.member + a.motive;
  const skills = a.training + a.talks + a.research + a.methods + a.elsewhere + SKILLS.reduce((sum, id) => sum + a[id], 0);
  const f = {
    degree: a.field ? DEGREE[a.degree] : 1,
    position: Math.min(a.position, 2),
    portfolio: portfolio(band(experience, 5, 9), band(skills, 10, 24), a.awards),
    certified: a.certified,
  };
  return { level: level(f), experience, skills, awards: a.awards, factors: f };
}

const UP = {
  certified: ['', '3 certified skills', '8 certified skills', 'All 14 certified skills'],
  portfolio: ['', 'A relevant portfolio', 'A highly relevant portfolio'],
  degree: ['', '', 'A master’s in a fitting field', 'A PhD in a fitting field', 'A higher doctorate in a fitting field'],
  position: ['', 'An assistant professor post', 'An associate professor post'],
};
/** The smallest single change that would raise the level, or null */
export function nextStep(result) {
  let best = null;
  for (const key of Object.keys(UP)) for (let v = result.factors[key] + 1; v < UP[key].length; v++) {
    const to = level({ ...result.factors, [key]: v }), steps = v - result.factors[key];
    if (to > result.level && (!best || steps < best.steps)) best = { steps, to, text: UP[key][v] };
  }
  return best;
}
export const missing = (a) => ASKS.filter((q) => a[q.id] == null);

const fill = (first, rest) => Object.fromEntries(ASKS.map((q, i) => [q.id, first[q.id] ?? rest[i % rest.length]]));
export const PEOPLE = [
  { name: 'Elena', about: 'New lecturer', answers: fill({ position: 0, degree: 2, field: 1, years: 0, courses: 1, elsewhere: 0, awards: 0, motive: 2, certified: 0 }, [1, 0, 1, 0]) },
  { name: 'Omar', about: 'Assistant professor', answers: fill({ position: 1, degree: 3, field: 2, years: 1, courses: 2, elsewhere: 1, awards: 1, motive: 2, certified: 2 }, [1, 1, 2, 1]) },
  { name: 'Grace', about: 'Full professor', answers: fill({ position: 3, degree: 4, field: 2, years: 2, courses: 2, awards: 2, motive: 2, certified: 2 }, [2, 2, 1, 2]) },
];
