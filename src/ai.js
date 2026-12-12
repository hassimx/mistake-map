// Small language models that run inside the browser with transformers.js.
// The model files download once (about 40 MB) and are cached by the browser;
// the text of your mistakes never leaves the device.

const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2";

const LABELS = {
  slip: "careless slip",
  rule: "missing knowledge of a rule or formula",
  misread: "misreading the question",
  time: "running out of time"
};

let lib = null;
let classifier = null;
let embedder = null;

async function library() {
  if (!lib) lib = await import(`${LIB}/dist/transformers.min.js`);
  return lib;
}

export async function warmUp(onProgress) {
  const { pipeline } = await library();
  const progress_callback = (p) => {
    if (p.status === "progress" && onProgress) onProgress(p.file, p.progress);
  };
  classifier ??= await pipeline("zero-shot-classification", "Xenova/nli-deberta-v3-xsmall", { dtype: "q8", progress_callback });
  embedder ??= await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { dtype: "q8", progress_callback });
}

export function ready() {
  return Boolean(classifier && embedder);
}

// Returns the most likely kind and how sure the model is (0-1).
export async function classify(text) {
  const kinds = Object.keys(LABELS);
  const out = await classifier(text, kinds.map((k) => LABELS[k]), {
    hypothesis_template: "This mistake is caused by {}."
  });
  const kind = kinds[kinds.findIndex((k) => LABELS[k] === out.labels[0])];
  return { kind, score: out.scores[0] };
}

export async function embed(texts) {
  const t = await embedder(texts, { pooling: "mean", normalize: true });
  return t.tolist();
}
