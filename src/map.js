// Draws the map as a grid of ink dots: rows are topics, columns are kinds.
// A dot's size follows the number of mistakes; red for open, green for fixed.

const NS = "http://www.w3.org/2000/svg";

function node(tag, attrs, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text;
  return n;
}

export function drawMap(svg, rows, kinds, onPick) {
  const keys = Object.keys(kinds);
  const left = 180;
  const col = 150;
  const rowH = 58;
  const top = 56;
  const width = left + col * keys.length + 20;
  const height = top + Math.max(rows.length, 1) * rowH + 10;
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.replaceChildren();

  keys.forEach((k, i) => {
    svg.append(node("text", { x: left + col * i + col / 2, y: 30, class: "mh", "text-anchor": "middle" }, kinds[k].short));
  });

  if (rows.length === 0) {
    svg.append(node("text", { x: width / 2, y: top + 30, class: "empty", "text-anchor": "middle" }, "Your map fills in as you log mistakes."));
    return;
  }

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  rows.forEach((r, ri) => {
    const y = top + ri * rowH + rowH / 2;
    svg.append(node("line", { x1: 0, x2: width, y1: y + rowH / 2, y2: y + rowH / 2, class: "rule" }));
    svg.append(node("text", { x: 8, y: y + 6, class: "mt" }, r.topic.length > 20 ? `${r.topic.slice(0, 19)}…` : r.topic));
    keys.forEach((k, ci) => {
      const { open, fixed } = r.cells[k];
      const total = open + fixed;
      if (!total) return;
      const cx = left + col * ci + col / 2;
      const g = node("g", { class: "dot", tabindex: "0", role: "button",
        "aria-label": `${r.topic}, ${kinds[k].label}: ${open} open, ${fixed} fixed` });
      const radius = 9 + Math.min(total, 6) * 3;
      if (fixed) g.append(node("circle", { cx, cy: y, r: radius, class: "fixed" }));
      if (open) {
        const share = open / total;
        g.append(node("circle", { cx, cy: y, r: Math.max(7, radius * Math.sqrt(share)), class: "open" }));
      }
      g.append(node("text", { x: cx, y: y + 5, class: "n", "text-anchor": "middle" }, String(total)));
      g.addEventListener("click", () => onPick(r.topic, k));
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(r.topic, k); } });
      if (!reduce) g.style.animationDelay = `${(ri * keys.length + ci) * 40}ms`;
      svg.append(g);
    });
  });
}
