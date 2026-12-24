# Credits and licenses

Each of these keeps its own license, whatever happens to the rest of this repo.

| What | From | License or terms |
|---|---|---|
| Whisper Tiny (English) | [OpenAI](https://huggingface.co/openai/whisper-tiny.en), converted by [onnx-community](https://huggingface.co/onnx-community/whisper-tiny.en) | Apache 2.0 |
| all-MiniLM-L6-v2 | [Sentence Transformers](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), converted by [Xenova](https://huggingface.co/Xenova/all-MiniLM-L6-v2) | Apache 2.0 |
| Transformers.js | [Hugging Face](https://github.com/huggingface/transformers.js) | Apache 2.0, in `site/vendor/LICENSE-transformers.txt` |
| ONNX Runtime Web | [Microsoft](https://github.com/microsoft/onnxruntime) | MIT |
| Leaflet | [Leaflet](https://leafletjs.com) | BSD 2-Clause, in `site/vendor/leaflet-license.txt` |
| Archivo font | [Omnibus-Type](https://github.com/Omnibus-Type/Archivo) | SIL Open Font License 1.1 |
| Dog parks and vets in `site/data/places/`, and the map | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | Open Database License (ODbL) |
| Cities and ZIP codes in `site/data/` | [U.S. Census Bureau](https://www.census.gov/geographies/reference-files.html) | Public domain |
| Aerial photos | [U.S. Geological Survey](https://basemap.nationalmap.gov) | Public domain |
| Clinical trials | [ClinicalTrials.gov](https://clinicaltrials.gov), loaded live | U.S. government data |
| Movie details and pictures | [TMDB](https://www.themoviedb.org), loaded live | This product uses the TMDB API but is not endorsed or certified by TMDB. |
| Notes about dogs | Short summaries of [ASPCA](https://www.aspca.org) and [American Kennel Club](https://www.akc.org) articles, each linked on the page | The articles belong to their publishers |
| Sample ChatGPT answers in `site/js/saved.js` | ChatGPT, with the date saved | Shown for comparison |

## Voices made with elevenlabs.io

The recordings in `site/voice/` were made with [ElevenLabs](https://elevenlabs.io) on its free plan. They need this credit and **can't be used commercially**. To use your own, put `ELEVENLABS_API_KEY` in `.env` and run `node make-voice.mjs`.
