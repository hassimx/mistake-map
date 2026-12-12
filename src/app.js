import { load, save, exportFile } from "./store.js";
import { newMistake, retry, dueToday, dayKey, isFixed, STEPS } from "./schedule.js";

const SUBJECTS = { maths: "Maths", physics: "Physics", chemistry: "Chemistry", cs: "Programming", english: "English", other: "Other" };

let list = load();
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

function stepDots(m) {
  return el("span", { class: "steps", "aria-label": `${Math.min(m.step, STEPS.length)} of ${STEPS.length} retries done` },
    ...STEPS.map((_, i) => el("i", { class: i < m.step ? "on" : "" })));
}

function queueItem(m) {
  const ok = el("button", { class: "btn small ok", type: "button" }, "Got it right");
  const miss = el("button", { class: "btn small miss", type: "button" }, "Wrong again");
  ok.addEventListener("click", () => { list = list.map((x) => (x.id === m.id ? retry(x, true, today()) : x)); commit(); });
  miss.addEventListener("click", () => { list = list.map((x) => (x.id === m.id ? retry(x, false, today()) : x)); commit(); });
  return el("li", { class: "q" },
    el("p", { class: "meta" }, `${SUBJECTS[m.subject] || m.subject} · ${m.topic}`),
    el("p", { class: "prob" }, m.problem),
    el("details", {}, el("summary", {}, "What went wrong last time"), el("p", {}, m.what)),
    el("div", { class: "acts" }, ok, miss));
}

function listItem(m) {
  const when = isFixed(m) ? "Fixed" : `Next retry ${m.next}`;
  return el("li", { class: "m" },
    el("p", { class: "t" }, `${m.topic} — ${m.problem.split("\n")[0].slice(0, 80)}`),
    stepDots(m),
    el("p", { class: "what" }, `${m.what.slice(0, 120)} · ${when}`));
}

function render() {
  const due = dueToday(list, today());
  document.getElementById("today-count").textContent = list.length === 0
    ? "Log your first mistake and it will come back here tomorrow."
    : due.length === 0
      ? "Nothing to retry today. Come back tomorrow."
      : `${due.length} to retry today.`;
  document.getElementById("queue").replaceChildren(...due.map(queueItem));
  document.getElementById("list").replaceChildren(...[...list].reverse().map(listItem));

  const topics = [...new Set(list.map((m) => m.topic))];
  document.getElementById("topics").replaceChildren(...topics.map((t) => el("option", { value: t })));
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const d = new FormData(form);
  const m = newMistake({
    subject: d.get("subject"),
    topic: String(d.get("topic")).trim().toLowerCase(),
    problem: String(d.get("problem")).trim(),
    what: String(d.get("what")).trim()
  }, today());
  list = [...list, m];
  commit();
  form.problem.value = "";
  form.what.value = "";
  document.getElementById("saved").textContent = `Added. It comes back on ${m.next}.`;
  form.problem.focus();
});

document.getElementById("export").addEventListener("click", () => exportFile(list));

render();
