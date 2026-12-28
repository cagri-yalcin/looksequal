// Is the text that is stored equal to the value that was sent? Twelve ways to ask, and each has its rule. No dependencies.
// The value that was sent: { type: "text" | "number" | "bool" | "null", text }. A number keeps the way it was written.
const YES = "yes", NO = "no", ERROR = "error";
const yes = (b) => (b ? YES : NO);

const NUMBER = "[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?", SPACE = "[ \\t\\n\\r\\v\\f]*";
/** PHP: is the whole text a number? PHP 8 also allows spaces behind it. */
const wholly = (s, behind) => { const m = new RegExp(`^${SPACE}(${NUMBER})${behind ? SPACE : ""}$`).exec(s); return m ? Number(m[1]) : null; };
/** The number at the front of a text, or 0 if there is none. "9f3a" is 9, "abc" is 0. */
export const front = (s) => { const m = new RegExp(`^${SPACE}(${NUMBER})`).exec(s); return m ? Number(m[1]) : 0; };

function php(version) {
  const number = (s) => wholly(s, version === 8);
  return (stored, sent) => {
    if (sent.type === "null") return yes(stored === "");
    if (sent.type === "bool") return yes((stored !== "" && stored !== "0") === (sent.text === "true"));
    const a = number(stored);
    if (sent.type === "number") return yes(a !== null ? a === Number(sent.text) : version === 7 && front(stored) === Number(sent.text));
    // Two numbers that are both too large are compared as texts.
    const b = number(sent.text);
    return yes(stored === sent.text || (a !== null && b !== null && a === b && Number.isFinite(a)));
  };
}
const same = (stored, sent) => yes(sent.type === "text" && stored === sent.text);
const js = (sent) => (sent.type === "number" ? Number(sent.text) : sent.type === "bool" ? sent.text === "true" : sent.type === "null" ? null : sent.text);
const fold = (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
const mysql = (pad) => (stored, sent) => {
  if (sent.type === "null") return NO;
  if (sent.type === "text") { const t = (s) => fold(pad ? s.replace(/ +$/, "") : s); return yes(t(stored) === t(sent.text)); }
  return yes(front(stored) === (sent.type === "bool" ? Number(sent.text === "true") : Number(sent.text)));
};
/** SQLite turns the number into a text first: 1 is "1" and 1.0 is "1.0". */
const sqlite = (stored, sent) => {
  if (sent.type === "null") return NO;
  if (sent.type === "text") return yes(stored === sent.text);
  if (sent.type === "bool") return yes(stored === (sent.text === "true" ? "1" : "0"));
  const n = Number(sent.text);
  return yes(stored === (/^-?\d+$/.test(sent.text) ? String(n === 0 ? 0 : n) : Number.isInteger(n) ? `${Object.is(n, -0) ? 0 : n}.0` : String(n)));
};
const W = (id, name, code, rule, group) => ({ id, name, code, rule, group });
export const WAYS = [
  W("mysql", "MySQL", "where token = …", mysql(false), "database"), W("mariadb", "MariaDB", "where token = …", mysql(true), "database"),
  W("sqlite", "SQLite", "where token = …", sqlite, "database"), W("postgres", "PostgreSQL", "where token = …", (a, b) => (b.type === "number" || b.type === "bool" ? ERROR : same(a, b)), "database"),
  W("php7", "PHP 7", "$token == $sent", php(7), "code"), W("php8", "PHP 8", "$token == $sent", php(8), "code"),
  W("php-strict", "PHP", "$token === $sent", same, "code"), W("php-hash", "PHP", "hash_equals($token, $sent)", (a, b) => (b.type === "text" ? same(a, b) : ERROR), "code"),
  W("js", "JavaScript", "token == sent", (a, b) => yes(a == js(b)), "code"), W("js-strict", "JavaScript", "token === sent", same, "code"),
  W("python", "Python", "token == sent", same, "code"), W("ruby", "Ruby", "token == sent", same, "code"),
];
export const compare = (stored, sent) => WAYS.map((w) => ({ id: w.id, name: w.name, code: w.code, group: w.group, answer: w.rule(stored, sent) }));
/** The way JSON is written: 0, "0", true, null. Null if it is none of these. */
export function parse(text) {
  const t = text.trim();
  if (t === "true" || t === "false") return { type: "bool", text: t };
  if (t === "null") return { type: "null", text: t };
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(t)) return { type: "number", text: t };
  if (t.startsWith('"')) try { const s = JSON.parse(t); if (typeof s === "string") return { type: "text", text: s }; } catch { return null; }
  return null;
}
/** Numbers of more than 15 digits are compared in ways of their own. */
export const long = (stored, sent) => /\d{16}/.test(stored.replace(".", "")) || (sent.type !== "null" && /\d{16}/.test(sent.text.replace(".", "")));
/** How many of a thousand random tokens of 32 hex digits does MySQL take for this number? The tokens are always the same ones. */
export function fits(sent) {
  let s = 20261229, n = 0;
  const next = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0).toString(16).padStart(8, "0"); };
  for (let i = 0; i < 1000; i++) if (front(next() + next() + next() + next()) === Number(sent.text)) n++;
  return n;
}
