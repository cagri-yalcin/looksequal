import { compare, fits, long, parse } from "./equal.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const NAME = { text: "a text", number: "a number", bool: "true or false", null: "nothing" };
const HEAD = { yes: "equal", no: "not equal", error: "refuses to compare" };

function go() {
  const stored = $("stored").value, sent = parse($("sent").value), clear = (a, b) => { $("answer").textContent = a; $("why").textContent = b; $("found").replaceChildren(); };
  if (!sent) return clear("Write it as in JSON.", 'A text needs quotes: "9f3a". Without them there are numbers, true, false and null.');
  if (long(stored, sent)) return clear("Too many digits.", "Numbers of more than 15 digits are not in here.");
  const rows = compare(stored, sent), of = (a) => rows.filter((r) => r.answer === a), yes = of("yes").length, exact = sent.type === "text" && sent.text === stored;
  $("answer").textContent = exact ? "The very same text." : yes ? `${yes} of ${rows.length} take them for equal.` : "Nobody takes them for equal.";
  $("why").textContent = sent.type === "number" ? `Of 1000 random tokens of 32 hex digits, MySQL takes ${fits(sent)} for this number.` : exact ? "" : `What was sent is ${NAME[sent.type]}.`;
  $("found").replaceChildren(...["yes", "error", "no"].filter((a) => of(a).length).map((a) => el("section", { className: a }, el("h3", { textContent: HEAD[a] }), el("ul", {}, ...of(a).map((r) => el("li", {}, el("b", { textContent: r.name }), el("code", { textContent: r.code })))))));
}
for (const b of document.querySelectorAll("[data-b]")) b.addEventListener("click", () => { $("stored").value = b.dataset.a; $("sent").value = b.dataset.b; go(); });
$("ask").addEventListener("input", go);
$("ask").addEventListener("submit", (e) => e.preventDefault());
$("stored").value = "9f3a"; $("sent").value = "9";
go();
