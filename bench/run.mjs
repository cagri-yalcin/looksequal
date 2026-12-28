// The real programs: how to call them, and which ways each of them answers for.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const at = (f) => fileURLToPath(new URL(`programs/${f}`, import.meta.url)), env = (name, other) => (process.env[name] ?? other).split(" ");
const hex = (s) => Buffer.from(s).toString("hex");
const MY = {
  text: (s) => `convert(x'${hex(s)}' using utf8mb4)`, start: "set names utf8mb4;\ncreate database if not exists looksequal;\nuse looksequal;",
};
export const RUN = {
  python: { command: ["python3", at("equal.py")], ids: ["python"] },
  node: { command: ["node", at("equal.cjs")], ids: ["js", "js-strict"] },
  ruby: { command: [process.env.RUBY ?? "ruby", at("equal.rb")], ids: ["ruby"] },
  php: { command: env("PHP", `php ${at("equal.php")}`), ids: [process.env.PHP ? "php7" : "php8", "php-strict", "php-hash"] },
  mysql: { command: [...env("MYSQL", "mysql -uroot -h127.0.0.1 -P3306"), "-N", "-B"], ids: ["mysql"], sql: "mysql", collation: "utf8mb4_0900_ai_ci" },
  mariadb: { command: [...env("MARIA", "mysql -uroot -h127.0.0.1 -P3307"), "-N", "-B"], ids: ["mariadb"], sql: "mysql", collation: "utf8mb4_general_ci" },
  sqlite: { command: ["sqlite3", ":memory:"], ids: ["sqlite"], sql: "sqlite" },
  postgres: { command: [...env("PSQL", "psql"), "-qAt"], ids: ["postgres"], sql: "postgres" },
};
/** Each stored text is a row in a real text column. The question names the row and compares, as a login does. */
function sql(r, cases) {
  const text = { mysql: MY.text, sqlite: (s) => `cast(x'${hex(s)}' as text)`, postgres: (s) => `convert_from('\\x${hex(s)}','UTF8')` }[r.sql];
  const value = (g) => (g.type === "text" ? text(g.text) : g.text), rows = [], out = [];
  for (let i = 0; i < cases.length; i += 500) rows.push(`insert into t values ${cases.slice(i, i + 500).map(([s], k) => `(${i + k},${text(s)})`).join(",")};`);
  if (r.sql === "mysql") out.push(MY.start, `create temporary table t (n int primary key, token varchar(200) character set utf8mb4 collate ${r.collation});`);
  if (r.sql === "sqlite") out.push("create table t (n integer primary key, token text);");
  if (r.sql === "postgres") out.push("create temp table t (n int primary key, token text);", "create function pg_temp.ask(q text) returns text language plpgsql as $$ declare c int; begin execute q into c; return case when c > 0 then 'yes' else 'no' end; exception when undefined_function then return 'error'; end $$;");
  out.push(...rows);
  cases.forEach(([, g], i) => {
    const q = `select count(*) from t where n = ${i} and token = ${value(g)}`;
    out.push(r.sql === "postgres" ? `select pg_temp.ask($q$${q}$q$);` : `select case when count(*) > 0 then 'yes' else 'no' end from t where n = ${i} and token = ${value(g)};`);
  });
  return `${out.join("\n")}\n`;
}
export function real(name, cases) {
  const r = RUN[name], json = ([s, g]) => `[${JSON.stringify(s)},${g.type === "text" ? JSON.stringify(g.text) : g.text}]`;
  const input = r.sql ? sql(r, cases) : `${cases.map(json).join("\n")}\n`;
  const done = spawnSync(r.command[0], r.command.slice(1), { input, maxBuffer: 1 << 29 });
  const out = (done.stdout ?? "").toString().trim().split("\n").map((l) => l.trim().split(" "));
  if (done.status || out.length !== cases.length) throw new Error(`${name}: ${out.length} answers for ${cases.length} questions. ${done.error ?? done.stderr.toString().slice(-1200)}`);
  return r.ids.map((_, i) => out.map((l) => l[i]));
}
