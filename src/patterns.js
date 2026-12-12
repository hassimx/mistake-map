// Groups mistakes whose descriptions mean nearly the same thing.
// Input vectors are already normalised, so the dot product is the cosine.

export function cosine(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

// Single-link clustering with a threshold: any two mistakes closer than
// `limit` end up in the same group. Only groups of 2+ are returned,
// biggest first.
export function groups(items, vectors, limit = 0.55) {
  const parent = items.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (cosine(vectors[i], vectors[j]) >= limit) parent[find(i)] = find(j);
    }
  }
  const byRoot = new Map();
  items.forEach((it, i) => {
    const r = find(i);
    if (!byRoot.has(r)) byRoot.set(r, []);
    byRoot.get(r).push(it);
  });
  return [...byRoot.values()].filter((g) => g.length > 1).sort((a, b) => b.length - a.length);
}

// Counts for the map: one row per topic, one column per kind.
export function grid(items, kinds, isFixed) {
  const rows = new Map();
  for (const m of items) {
    if (!rows.has(m.topic)) rows.set(m.topic, Object.fromEntries(kinds.map((k) => [k, { open: 0, fixed: 0 }])));
    const cell = rows.get(m.topic)[m.kind || "slip"];
    if (isFixed(m)) cell.fixed += 1; else cell.open += 1;
  }
  const openIn = (r) => Object.values(r).reduce((s, c) => s + c.open, 0);
  return [...rows.entries()]
    .map(([topic, cells]) => ({ topic, cells, open: openIn(cells) }))
    .sort((a, b) => b.open - a.open || a.topic.localeCompare(b.topic));
}
