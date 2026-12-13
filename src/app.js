import { load, save, exportFile } from "./store.js";
import { newMistake, retry, dueToday, dayKey, isFixed, STEPS } from "./schedule.js";
import { KINDS, guessByWords } from "./kinds.js";
import { groups, grid } from "./patterns.js";
import { drawMap } from "./map.js";
import { sample } from "./sample.js";

const SUBJECTS = { maths: "Maths", physics: "Physics", chemistry: "Chemistry", cs: "Programming", english: "English", other: "Other" };
const AI_KEY = "mistake-map:ai";
const SURE = 0.45; // below this the model's guess is shown as a question

let list = load();
let filter = null; // { topic, kind } from a tap on the map
let ai = null;     // the module, once loaded
const vectors = new Map(); // mistake id -> embedding
const today = () => dayKey(new Date());

const form = document.getElementById("form");

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else n.setAttribute(k, v);
  }
  for (const k of kids) if (k !== null && k !== undefined) n.append(k);
  return n;
}

function commit() {
  save(list);
  render();
}

function update(id, fn) {
  list = list.map((m) => (m.id === id ? fn(m) : m));
  commit();
}

function stepDots(m) {
  return el("span", { class: "steps", "aria-label": `${Math.min(m.step, STEPS.length)} of ${STEPS.length} retries done` },
    ...STEPS.map((_, i) => el("i", { class: i < m.step ? "on" : "" })));
}

// A small select so the student can always correct the sorting.
function kindPicker(m) {
  const s = el("select", { class: `kind k-${m.kind || "none"}`, "aria-label": "Kind of mistake" },
    el("option", { value: "" }, "Which kind?"),
    ...Object.entries(KINDS).map(([k, v]) => {
      const o = el("option", { value: k }, v.label);
      if (k === m.kind) o.selected = true;
      return o;
    }));
  s.addEventListener("change", () => update(m.id, (x) => ({ ...x, kind: s.value || null, source: "me" })));
  const by = m.kind && m.source !== "me"
    ? el("span", { class: "by" }, m.source === "ai" ? "sorted by AI" : "sorted by key words")
    : null;
  return el("span", { class: "kind-wrap" }, s, by);
}

function queueItem(m) {
  const ok = el("button", { class: "btn small ok", type: "button" }, "Got it right");
  const miss = el("button", { class: "btn small miss", type: "button" }, "Wrong again");
  ok.addEventListener("click", () => update(m.id, (x) => retry(x, true, today())));
  miss.addEventListener("click", () => update(m.id, (x) => retry(x, false, today())));
  const tip = m.kind ? el("p", { class: "tip" }, KINDS[m.kind].fix) : null;
  return el("li", { class: "q" },
    el("p", { class: "meta" }, `${SUBJECTS[m.subject] || m.subject} · ${m.topic}`),
    el("p", { class: "prob" }, m.problem),
    tip,
    el("details", {}, el("summary", {}, "What went wrong last time"), el("p", {}, m.what)),
    el("div", { class: "acts" }, ok, miss));
}

function listItem(m) {
  const when = isFixed(m) ? "Fixed" : `Next retry ${m.next}`;
  return el("li", { class: `m${isFixed(m) ? " fixed" : ""}` },
    el("div", { class: "m-main" },
      el("p", { class: "t" }, `${m.topic} — ${m.problem.split("\n")[0].slice(0, 80)}`),
      el("p", { class: "what" }, m.what.slice(0, 160)),
      el("p", { class: "when" }, when)),
    el("div", { class: "m-side" }, kindPicker(m), stepDots(m)));
}

function pick(topic, kind) {
  filter = { topic, kind };
  render();
  document.getElementById("all").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function renderPatterns() {
  const sec = document.getElementById("patterns-sec");
  const open = list.filter((m) => !isFixed(m));
  if (!ai || !ai.ready() || open.length < 2) { sec.hidden = true; return; }
  const missing = open.filter((m) => !vectors.has(m.id));
  if (missing.length) {
    const vs = await ai.embed(missing.map((m) => m.what));
    missing.forEach((m, i) => vectors.set(m.id, vs[i]));
  }
  const gs = groups(open, open.map((m) => vectors.get(m.id)));
  sec.hidden = gs.length === 0;
  document.getElementById("patterns").replaceChildren(...gs.map((g) => {
    const counts = {};
    g.forEach((m) => { if (m.kind) counts[m.kind] = (counts[m.kind] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return el("li", { class: "pat" },
      el("p", { class: "pat-h" }, `${g.length} times: ${g[0].what.slice(0, 90)}`),
      el("ul", {}, ...g.slice(1).map((m) => el("li", {}, `${m.topic}: ${m.what.slice(0, 90)}`))),
      top ? el("p", { class: "tip" }, KINDS[top[0]].fix) : null);
  }));
}

function render() {
  const due = dueToday(list, today());
  document.getElementById("today-count").textContent = list.length === 0
    ? "Log your first mistake and it will come back here tomorrow."
    : due.length === 0
      ? "Nothing to retry today. Come back tomorrow."
      : `${due.length} to retry today.`;
  document.getElementById("queue").replaceChildren(...due.map(queueItem));

  const f = document.getElementById("filter");
  let shown = [...list].reverse();
  if (filter) {
    shown = shown.filter((m) => m.topic === filter.topic && (m.kind || "slip") === filter.kind);
    const clear = el("button", { class: "link", type: "button" }, "show all");
    clear.addEventListener("click", () => { filter = null; render(); });
    f.replaceChildren(`Showing ${filter.topic}, ${KINDS[filter.kind].label.toLowerCase()} — `, clear);
    f.hidden = false;
  } else {
    f.hidden = true;
  }
  document.getElementById("list").replaceChildren(...shown.map(listItem));
  document.getElementById("clear-sample").hidden = !list.some((m) => m.sample);

  const topics = [...new Set(list.map((m) => m.topic))];
  document.getElementById("topics").replaceChildren(...topics.map((t) => el("option", { value: t })));

  drawMap(document.getElementById("mapsvg"), grid(list, Object.keys(KINDS), isFixed), KINDS, pick);
  renderPatterns();
}

async function sortKind(what) {
  const byWords = guessByWords(what);
  if (byWords) return { kind: byWords, source: "words" };
  if (ai && ai.ready()) {
    const { kind, score } = await ai.classify(what);
    if (score >= SURE) return { kind, source: "ai" };
  }
  return { kind: null, source: null };
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const d = new FormData(form);
  const what = String(d.get("what")).trim();
  const { kind, source } = await sortKind(what);
  const m = newMistake({
    subject: d.get("subject"),
    topic: String(d.get("topic")).trim().toLowerCase(),
    problem: String(d.get("problem")).trim(),
    what,
    kind,
    source
  }, today());
  list = [...list, m];
  commit();
  form.problem.value = "";
  form.what.value = "";
  document.getElementById("saved").textContent = kind
    ? `Added as “${KINDS[kind].label.toLowerCase()}”. It comes back on ${m.next}.`
    : `Added. It comes back on ${m.next}. Pick its kind in the list below.`;
  form.problem.focus();
});

async function turnOnAi() {
  const btn = document.getElementById("ai-on");
  const state = document.getElementById("ai-state");
  const bar = document.getElementById("ai-progress");
  btn.disabled = true;
  bar.hidden = false;
  state.textContent = "Downloading the models. This happens once.";
  try {
    ai = await import("./ai.js");
    await ai.warmUp((file, p) => { bar.value = Math.round(p); });
    try { localStorage.setItem(AI_KEY, "1"); } catch { /* fine */ }
    bar.hidden = true;
    btn.hidden = true;
    state.textContent = "On-device AI is on. New mistakes are sorted automatically, and repeating patterns appear on the map.";
    // Sort earlier mistakes that are still waiting for a kind.
    for (const m of list.filter((x) => !x.kind)) {
      const { kind, score } = await ai.classify(m.what);
      if (score >= SURE) list = list.map((x) => (x.id === m.id ? { ...x, kind, source: "ai" } : x));
    }
    commit();
  } catch (err) {
    ai = null;
    bar.hidden = true;
    btn.disabled = false;
    state.textContent = "Couldn't load the AI models. Check the connection and try again; key-word sorting still works.";
  }
}

document.getElementById("ai-on").addEventListener("click", turnOnAi);
document.getElementById("export").addEventListener("click", () => exportFile(list.filter((m) => !m.sample)));

document.getElementById("sample").addEventListener("click", () => {
  list = [...list.filter((m) => !m.sample), ...sample(today())];
  commit();
  document.getElementById("map").scrollIntoView({ behavior: "smooth", block: "start" });
});

document.getElementById("clear-sample").addEventListener("click", () => {
  list = list.filter((m) => !m.sample);
  for (const id of [...vectors.keys()]) if (id.startsWith("sample-")) vectors.delete(id);
  commit();
});

// Load a file saved with "Download my data"; entries already here are kept.
document.getElementById("import").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw new Error("not a list");
    const have = new Set(list.map((m) => m.id));
    const fresh = data.filter((m) => m && m.id && m.topic && m.problem && m.what && !have.has(m.id));
    list = [...list, ...fresh];
    commit();
    document.getElementById("saved").textContent = `Loaded ${fresh.length} mistakes from the file.`;
  } catch {
    document.getElementById("saved").textContent = "That file isn't a Mistake Map file. Use one saved with “Download my data”.";
  }
  e.target.value = "";
});

render();
try { if (localStorage.getItem(AI_KEY) === "1") turnOnAi(); } catch { /* storage blocked */ }
