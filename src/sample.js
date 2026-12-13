// A week of made-up mistakes so someone can see the map and patterns
// before logging their own. Dates are relative to today.

import { addDays, STEPS } from "./schedule.js";

const ROWS = [
  ["maths", "inequalities", "Solve −2x > 6", "I forgot to flip the inequality sign when dividing by a negative number", "slip", -6, 0, 0],
  ["maths", "inequalities", "Solve −3x ≤ 12", "Divided both sides by −3 and kept the ≤ sign, should have flipped it", "slip", -3, 0, 1],
  ["maths", "geometry", "A circle has area 50. Find its radius.", "The question asked for the radius but I gave the diameter", "misread", -5, 1, 0],
  ["maths", "geometry", "Circle with area 20π, find r", "Gave the diameter instead of the radius again", "misread", -2, 0, 0],
  ["maths", "geometry", "Area of a trapezoid with bases 4 and 6, height 3", "I did not know the formula for the area of a trapezoid", "rule", -9, 2, 4],
  ["physics", "kinematics", "A ball is thrown up at 20 m/s. How high does it go?", "Didn't know which equation of motion to use", "rule", -4, 1, 2],
  ["cs", "loops", "Sum all numbers in an array of length n", "My loop went one index too far and crashed", "slip", -7, 2, 3],
  ["english", "reading", "Section 3 of the reading test", "Ran out of time on the last passage", "time", -1, 0, 0],
  ["maths", "logarithms", "log₂ 8 + log₂ 4", "Forgot the rule log a + log b = log ab", "rule", -14, STEPS.length, 0]
];

export function sample(today) {
  return ROWS.map(([subject, topic, problem, what, kind, ago, step, inDays], i) => {
    const created = addDays(today, ago);
    const fixed = step >= STEPS.length;
    const retries = Array.from({ length: step }, (_, k) => ({ date: addDays(created, k + 1), ok: true }));
    return {
      id: `sample-${i}`,
      sample: true,
      created,
      subject,
      topic,
      problem,
      what,
      kind,
      source: "words",
      step,
      retries,
      next: fixed ? null : addDays(today, inDays)
    };
  });
}
