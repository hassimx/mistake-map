# Mistake Map

Most students fix a wrong answer once and move on, and the same mistake shows up again in the next test. Mistake Map is a notebook for the problems you got wrong: write down the problem and what happened in your own words, and it

- sorts each mistake into one of four kinds — careless slip, didn't know the rule, misread the question, ran out of time — and shows one concrete habit to fix it;
- draws a map of topics × kinds, so you can see where most of your mistakes come from;
- finds mistakes you described in nearly the same words and groups them into patterns;
- brings each problem back for a retry after 1, 3, 7, 16 and 35 days. Get it wrong again and it comes back tomorrow.

Live: https://hassimx.github.io/mistake-map/ — press "Try it with sample mistakes" to see a filled-in map.

## Private by design

Everything stays in your browser (localStorage). You can download your data as a file and load it on another device. Nothing is uploaded.

## How the sorting works

1. **Key words first.** A short list of English and Russian phrases ("ran out of time", "asked for … instead of", "didn't know the formula", "forgot to flip the sign", "не успела", "забыла поменять знак") catches most descriptions instantly and offline.
2. **On-device AI for the rest (optional).** With one click the page downloads two small open models (about 40 MB, once) and runs them in the browser with transformers.js:
   - `Xenova/nli-deberta-v3-xsmall` — zero-shot classification into the four kinds. If the model is less than 45% sure, the page asks the student to pick instead of guessing.
   - `Xenova/all-MiniLM-L6-v2` — sentence embeddings. Mistakes with cosine similarity above 0.55 are grouped into a pattern.
3. **The student always has the last word.** Every mistake has a dropdown to change its kind, and the label says whether it was sorted by key words, by the AI or by you.

## Run it

```
python3 -m http.server 8000
```

Open http://localhost:8000. Tests (Node 18+): `npm test`.

## Files

| File | What it does |
| --- | --- |
| `src/schedule.js` | Spaced retries: next date, right/wrong answers, what is due today |
| `src/kinds.js` | The four kinds, their fixes, key-word rules |
| `src/ai.js` | Loads the two models in the browser; classify and embed |
| `src/patterns.js` | Grouping by similarity; counts for the map |
| `src/map.js` | Draws the topic × kind map as SVG |
| `src/sample.js` | Sample mistakes for a first look |
| `src/app.js` | The page: logging, retry queue, list, import/export |
