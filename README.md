# AI demos that run in your browser

Eight of my projects, rebuilt as web pages anyone can try. Speech recognition and search by meaning run on the visitor's own device, so there are no AI servers to pay for and no keys to protect.

**[Try them](https://jamarandrade.netlify.app/#projects)**

| [Clinical Trial Matching](https://jamarandrade-demos.netlify.app/trials) | [First-Aid Chatbot](https://jamarandrade-demos.netlify.app/firstaid) |
|---|---|
| ![Clinical Trial Matching page](docs/trials.jpg) | ![First-Aid Chatbot page](docs/firstaid.jpg) |
| Describe a patient in a sentence and see studies that are recruiting now, live from ClinicalTrials.gov. | Ask a question out loud. It answers from a first-aid guide, or says the guide doesn't cover it. |

Also here: [AI Lead Agent](https://jamarandrade-demos.netlify.app/leads), [Canine Companion](https://jamarandrade-demos.netlify.app/canine), [CPU Scheduler](https://jamarandrade-demos.netlify.app/cpu), [Nozama](https://jamarandrade-demos.netlify.app/nozama), [Netflix Clone](https://jamarandrade-demos.netlify.app/movies) and [ENTER Pre-Registration](https://jamarandrade-demos.netlify.app/enter).

## How the AI works

```
your voice ──> Whisper Tiny ──> text ──> MiniLM ──> closest known meaning ──> plain rules ──> answer
```

1. **Hearing:** Whisper Tiny turns speech into text in a background worker, so the page never freezes. See [`brain.js`](site/js/brain.js).
2. **Understanding:** MiniLM turns the text into 384 numbers and compares them with example questions prepared ahead of time.
3. **Deciding:** ordinary code makes every decision that matters, so the model can't invent an answer.

| Demo | What the model does | What the rules do |
|---|---|---|
| First-Aid Chatbot | Finds the closest guide section | Catch emergencies first, and refuse questions the guide doesn't cover ([`guide.js`](site/js/guide.js)) |
| AI Lead Agent | Finds what a reply means, such as "wants to meet" or "asked about price" | Read the times and make, move or cancel the booking ([`agent.js`](site/js/agent.js)) |
| Canine Companion | Finds the closest note about dogs | Send sick or injured dogs to a vet ([`dog.js`](site/js/dog.js)) |
| Clinical Trial Matching | Whisper only | Read age, sex, condition and city, then check each study's limits ([`match.js`](site/js/match.js)) |

## How well it works

I wrote these test messages by hand, so treat the scores as a guide, not a benchmark.

- **AI Lead Agent:** understood 43 of 50 replies it had never seen. None of the 7 misses booked or canceled anything by mistake. I fixed those 7 afterward.
- **First-Aid Chatbot:** 35 of 38 new questions, after I fixed two it first missed. For the other three it said "not covered" instead of giving wrong advice.

## Run it

You need Node 20 or newer. There is nothing to install.

```bash
npm start
```

Then open http://127.0.0.1:7880/firstaid. To run the tests (one is skipped, because it compares scores with the private 2022 ENTER server):

```bash
npm test
```

## Where things are

- `site/`: the whole website, in plain HTML, CSS and JavaScript
- `site/models/`: Whisper Tiny and MiniLM, shrunk to 8 bits
- `site/data/`: U.S. dog parks, vets, cities and ZIP codes for Canine Companion
- `tests/`: checks for the rules, with no browser needed
- `build-vectors.mjs`: prepares the example questions again after you change them
- `build-places.mjs`, `build-races.py` and `make-voice.mjs`: remake the places, races and recorded voices

## The original projects

These pages are my own rebuilds. Several of the originals were team projects:

- **First-Aid Chatbot (2023):** Cesaire Civil, Diego Gama, Charles Bazile, Christopher Rodriguez and me. It won a Senior Project Award at Florida Atlantic University.
- **Clinical Trial Matching:** Jhansy Harshitha Vankayalapati and me
- **Canine Companion (2024):** Rawan, Paulina, Jenna Leali, Marty Cheng and me
- **Netflix Clone (2023):** Colton, Steven, Enrique and me
- **ENTER Pre-Registration (2022):** Charles Bazile, Rodolfo Andrés Rivas Matta and me
- **Nozama:** Jordan Diaz, Eyan Eubanks and me

The models, data and voices come from others. See [CREDITS.md](CREDITS.md).

**The health demos are for learning only and aren't medical or veterinary advice.** In an emergency, call 911.
