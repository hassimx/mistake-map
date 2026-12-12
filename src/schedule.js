// Spaced retries. A mistake comes back after 1, 3, 7, 16 and 35 days.
// Solving it right moves it one step further; getting it wrong again
// sends it back to tomorrow. After the last step it counts as fixed.

export const STEPS = [1, 3, 7, 16, 35];

export function dayKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(key, n) {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

export function newMistake(fields, today) {
  return {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    created: today,
    step: 0,
    next: addDays(today, STEPS[0]),
    retries: [],
    ...fields
  };
}

export function isFixed(m) {
  return m.step >= STEPS.length;
}

export function retry(m, ok, today) {
  const retries = [...m.retries, { date: today, ok }];
  if (!ok) return { ...m, retries, step: 0, next: addDays(today, STEPS[0]) };
  const step = m.step + 1;
  const next = step >= STEPS.length ? null : addDays(today, STEPS[step]);
  return { ...m, retries, step, next };
}

export function dueToday(list, today) {
  return list
    .filter((m) => !isFixed(m) && m.next <= today)
    .sort((a, b) => (a.next < b.next ? -1 : a.next > b.next ? 1 : 0));
}
