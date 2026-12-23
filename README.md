# First-Aid Chatbot and Clinical Trial Matching, web demos

Two pages for jamarandrade.netlify.app: `/firstaid` and `/trials`.

    cp .env.example .env
    node dev-server.mjs        # http://127.0.0.1:7880/firstaid and /trials
    node --test tests/

- `site/` is the whole website. Whisper Tiny and MiniLM run in the visitor's browser from `site/models/`.
- `netlify/functions/compare.mjs` asks ChatGPT the same question. On Netlify, set `OPENAI_API_KEY` as a secret environment variable and set a monthly budget limit at OpenAI. Without a key, the page says the comparison is off.
- `node make-voice.mjs` records the spoken answers with ElevenLabs. It needs `ELEVENLABS_API_KEY` in `.env`, on your computer only.
- After changing the guide in `site/js/guide.js`, run `build-vectors.mjs`, and `make-voice.mjs` if you use recorded voices.

This is a student project, not medical advice.
