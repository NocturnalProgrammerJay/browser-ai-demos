# First-Aid Chatbot and Clinical Trial Matching, web demos

Two pages for jamarandrade.netlify.app: `/firstaid` and `/trials`.

    cp .env.example .env
    node dev-server.mjs        # http://127.0.0.1:7880/firstaid and /trials
    node --test tests/

- `site/` is the whole website. Whisper Tiny and MiniLM run in the visitor's browser from `site/models/`.
- `site/js/saved.js` holds real ChatGPT answers to the three sample questions, with the date they were saved.
- `node make-voice.mjs` records the spoken answers with ElevenLabs. It needs `ELEVENLABS_API_KEY` in `.env`, on your computer only. Run it again after changing any spoken text.
- After changing the guide in `site/js/guide.js`, run `build-vectors.mjs`, and `make-voice.mjs` if you use recorded voices.

This is a student project, not medical advice.

## AI Lead Agent

`site/leads.html` lets a visitor answer a sales email in their own words. MiniLM finds the meaning, and plain rules in `site/js/agent.js` read the times and make every booking. Nothing is sent. After changing `MEANINGS`, run `build-vectors.mjs` again.

## Netflix Clone

`site/movies.html` shows the live 2023 app's own data. `netlify.toml` passes four of its addresses through, so no key is needed here. Favorites stay in the visitor's browser.
