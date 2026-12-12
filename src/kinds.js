// The four kinds of mistakes, and a quick keyword check that runs before
// (or instead of) the AI model. Keywords cover English and Russian.

export const KINDS = {
  slip: { label: "Careless slip", short: "Slip", hint: "You knew how, but a small step went wrong.", fix: "Slow down on that step and check it once." },
  rule: { label: "Didn't know the rule", short: "Missing rule", hint: "A formula, rule or idea was missing.", fix: "Re-learn the rule, then solve two fresh problems with it." },
  misread: { label: "Misread the question", short: "Misread", hint: "You answered a different question.", fix: "Underline what is asked before you start." },
  time: { label: "Ran out of time", short: "Out of time", hint: "You could do it, just not fast enough.", fix: "Practise this type with a timer." }
};

const PATTERNS = {
  time: [/\b(ran|run|running) out of time\b/i, /\bno time\b/i, /\btoo slow\b/i, /\btimer?\b/i, /не успел/i, /времени не хватило/i, /не хватило времени/i],
  misread: [/\bmisread\b/i, /\bread (it )?wrong\b/i, /\bdidn'?t read\b/i, /\basked (for|about)\b/i, /\binstead of\b/i, /\bwrong question\b/i, /невнимательно прочит/i, /не так понял/i, /спрашивали/i, /вместо/i],
  rule: [/\bdidn'?t know\b/i, /\bdid not know\b/i, /\bdon'?t remember (the|how)\b/i, /\bdon'?t know\b/i, /\bforgot (the )?(formula|rule|definition|theorem)\b/i, /\bnever learn/i, /\bno idea\b/i, /\bformula\b/i, /не знал/i, /не помнил[аи]? формул/i, /забыл[аи]? формул/i, /не знаю/i],
  slip: [/\bcareless\b/i, /\bsilly\b/i, /\btypo\b/i, /\bslip\b/i, /\bforgot to\b/i, /\bsign\b/i, /\bcopied wrong\b/i, /\bmiscalculat/i, /\barithmetic\b/i, /\boff by one\b/i, /\bone (index|step) too far\b/i, /\bwrote .{0,30}wrong\b/i, /\bunits?\b/i, /невнимательн/i, /забыл[аи]? (поменять|перевернуть|знак)/i, /ошибся в подсч/i, /посчитал[аи]? неправильно/i]
};

// Order matters: "ran out of time" beats everything, and "didn't know the
// formula" should win over a stray "forgot to".
const ORDER = ["time", "misread", "rule", "slip"];

export function guessByWords(text) {
  for (const kind of ORDER) {
    if (PATTERNS[kind].some((re) => re.test(text))) return kind;
  }
  return null;
}
