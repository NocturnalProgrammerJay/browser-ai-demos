// Asks a general chatbot the same question, with no guide. The API key stays on the server.
import { urgency } from '../../site/js/guide.js';

const reply = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const SYSTEM = 'Answer in plain text, with no markdown, in at most 80 words.';

const PROVIDERS = {
  openai: { url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4.1-mini', name: 'ChatGPT', note: (m) => `OpenAI’s ${m}, answering from general knowledge` },
  // For trying the page locally without paying. It is always labelled as Llama, never as ChatGPT.
  ollama: { url: 'http://localhost:11434/v1/chat/completions', model: 'llama3.2', name: 'Llama 3.2', note: () => 'Standing in for ChatGPT on this computer' },
};

export default async (request) => {
  if (request.method !== 'POST') return reply(405, { error: 'Use POST.' });
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return reply(403, { error: 'Not allowed.' });
  let question;
  try { question = (await request.json()).question; } catch { /* handled below */ }
  if (typeof question !== 'string' || !(question = question.trim()) || question.length > 300) return reply(400, { error: 'Ask a question of up to 300 characters.' });
  if (urgency(question)) return reply(422, { error: 'This could be an emergency. Call 911 or your local emergency number.' });

  const provider = PROVIDERS[process.env.COMPARE_PROVIDER || 'openai'];
  const key = process.env.OPENAI_API_KEY;
  const off = { error: 'The live comparison is switched off right now.' };
  if (!provider || (provider === PROVIDERS.openai && !key)) return reply(503, off);
  const model = process.env.COMPARE_MODEL || provider.model;
  try {
    const response = await fetch(provider.url, {
      method: 'POST', signal: AbortSignal.timeout(25000),
      headers: { 'content-type': 'application/json', ...(key && provider === PROVIDERS.openai && { authorization: `Bearer ${key}` }) },
      body: JSON.stringify({ model, max_completion_tokens: 220, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: question }] }),
    });
    if (!response.ok) { console.error('compare: provider answered', response.status); return reply(503, off); }
    const text = (await response.json()).choices?.[0]?.message?.content?.trim();
    return text ? reply(200, { name: provider.name, note: provider.note(model), text }) : reply(503, off);
  } catch (error) {
    console.error('compare:', error.name);
    return reply(503, off);
  }
};

export const config = { path: '/api/compare', rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
