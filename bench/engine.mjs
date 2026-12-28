// Random texts and values: the real programs and this tool have to agree on whether they are equal.
//   node bench/engine.mjs 5000 1 [program ...]
import { WAYS, long } from "../site/equal.js";
import { RUN, real } from "./run.mjs";

const total = Number(process.argv[2] ?? 2000), only = process.argv.slice(4);
let s = Number(process.argv[3] ?? 1) * 2654435761 >>> 0;
const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = (l) => l[int(0, l.length - 1)], maybe = (p) => rnd() < p;
const some = (letters, a, b) => Array.from({ length: int(a, b) }, () => pick(letters)).join("");
const number = () => `${maybe(0.2) ? "-" : ""}${pick(["0", "1", "9", String(int(0, 99)), String(int(0, 1e9))])}${pick(["", "", ".0", ".5", ".25", `.${int(1, 99)}`])}`;
const text = () => pick([
  () => some("0123456789abcdef", 1, 12), () => some("0123456789abcdef", 1, 3), () => `0e${some("0123456789", 1, 6)}`, () => number(), () => pick(["", "0", "1", "true", "false", "null", "abc", "ABC", "0x1A", "0b1", "1_000", "1,5", "+", "-", ".", "e5", "Infinity", "NaN", "inf"]),
  () => `${pick(["", " ", "\t", "\n", "0", "00", "+", "-", "."])}${number()}${pick(["", " ", "\n", "e", "e2", "E1", "e+1", "e-1", ".", "abc", " x", "  ", "'"])}`, () => some("abXY -", 0, 5),
])();
const lead = (t) => /^\s*[+-]?\d*\.?\d*/.exec(t)[0].trim();
function one() {
  for (;;) {
    const stored = text(), near = lead(stored), clean = /^-?(0|[1-9]\d*)(\.\d+)?$/;
    const sent = pick([
      () => ({ type: "number", text: number() }), () => (clean.test(near) ? { type: "number", text: near } : { type: "number", text: "0" }), () => ({ type: "text", text: text() }),
      () => ({ type: "text", text: pick([stored, stored.toUpperCase(), `${stored} `, ` ${stored}`, near, `0${stored}`, `${near}.0`, `0e${int(0, 99)}`]) }), () => ({ type: "bool", text: pick(["true", "false"]) }), () => ({ type: "null", text: "null" }),
    ])();
    // Decimals are kept short, and numbers within fifteen digits. More than that is not in the tool.
    if (!long(stored, sent) && (sent.type !== "number" || /^-?\d+(\.\d{1,4})?$/.test(sent.text))) return [stored, sent];
  }
}
let asked = 0, bad = 0;
for (const name in RUN) {
  if (only.length && !only.includes(name)) continue;
  const cases = Array.from({ length: total }, one), answers = real(name, cases);
  RUN[name].ids.forEach((id, j) => {
    const way = WAYS.find((w) => w.id === id), wrong = [];
    let loose = 0;
    cases.forEach(([a, b], i) => { const said = answers[j][i], mine = way.rule(a, b); if (said !== mine) wrong.push([a, b, said, mine]); if (said === "yes" && !(b.type === "text" && a === b.text)) loose++; });
    asked += total; bad += wrong.length;
    console.log(`${way.name.padEnd(12)}${way.code.padEnd(28)}${total - wrong.length} of ${total} the same   (equal, but not the same: ${loose})`);
    for (const [a, b, said, mine] of wrong.sort((x, y) => x[0].length - y[0].length).slice(0, Number(process.env.SHOW ?? 6))) console.log(`    ${JSON.stringify(a)} and ${b.type} ${JSON.stringify(b.text)}   it says ${said}, the tool ${mine}`);
  });
}
console.log(`all: ${asked - bad} of ${asked} the same`);
process.exit(bad ? 1 : 0);
