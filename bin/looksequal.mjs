#!/usr/bin/env node
import { parseArgs } from "node:util";
import { compare, fits, long, parse } from "../site/equal.js";

const HELP = `looksequal STORED SENT     who takes the text that is stored for the value that was sent?

  looksequal 9f3a 9
  looksequal 0e12345 '"0e99999"'
  looksequal abc true

STORED is a text: a token, a code, a hash. Use a made up one; it stays in the history of your shell.
SENT is written as in JSON: 9 is a number, "9" is a text, and there are true, false and null.

  --json   print the result as JSON
  --help   show this

Exit code: 0 only an exact match is a match, 1 somebody takes them for equal although they are not, 2 could not run`;

const stop = (why) => { console.error(`looksequal: ${why}`); process.exit(2); };
// A minus in front of a digit is a number, not an option.
const argv = process.argv.slice(2), names = argv.filter((a) => !/^--(json|help)$/.test(a));
let o;
try { o = parseArgs({ args: argv.filter((a) => /^--/.test(a)), options: { json: { type: "boolean" }, help: { type: "boolean" } } }).values; } catch (e) { stop(e.message); }
if (o.help) { console.log(HELP); process.exit(0); }
if (names.length !== 2) stop("give what is stored and what is sent; --help shows how");
const [stored, raw] = names, sent = parse(raw);
if (!sent) stop(`${JSON.stringify(raw)} is not written as in JSON; a text needs quotes: '${JSON.stringify(raw)}'`);
if (long(stored, sent)) stop("numbers of more than 15 digits are not in here");
const rows = compare(stored, sent), exact = sent.type === "text" && sent.text === stored;
if (o.json) console.log(JSON.stringify({ stored, sent, ways: rows }, null, 2));
else {
  const say = { yes: "EQUAL", no: "not equal", error: "refuses to compare" };
  console.log(`stored: ${JSON.stringify(stored)}   sent: ${sent.type} ${JSON.stringify(sent.text)}\n`);
  for (const r of rows) console.log(`  ${r.name.padEnd(12)}${r.code.padEnd(28)}${say[r.answer]}`);
  if (sent.type === "number") console.log(`\nMySQL takes this number for ${fits(sent)} of 1000 random tokens of 32 hex digits.`);
}
process.exitCode = !exact && rows.some((r) => r.answer === "yes") ? 1 : 0;
