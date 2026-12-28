// A token 9f3a is in the table. Does a question for the number 9 find it? And does the text "9", before and after?
const DATABASES = JSON.parse(process.env.AT ?? '{"MySQL":{"host":"127.0.0.1","port":3306,"user":"root"},"MariaDB":{"host":"127.0.0.1","port":3307,"user":"root"}}');
const q = "select count(*) c from t where token = ?";
const expect = (name, found, want) => { const said = found.map(Boolean).join(" "); console.log(`${name.padEnd(48)}${said}`); if (said !== want.join(" ")) process.exitCode = 1; };
(async () => {
  for (const [name, at] of Object.entries(DATABASES)) {
    const c = await require("mysql2/promise").createConnection({ ...at, database: "drivers" }), found = async (how, v) => (await c[how](q, [v]))[0][0].c;
    expect(`${name}, mysql2 query: 9`, [await found("query", 9)], [true]);
    // MySQL remembers that there was a number, as long as the statement lives. MariaDB does not.
    expect(`${name}, mysql2 execute: "9", 9, "9"`, [await found("execute", "9"), await found("execute", 9), await found("execute", "9")], [false, true, name === "MySQL"]);
    await c.end();
  }
  // The old driver cannot sign in to a new MySQL, so it asks MariaDB.
  const old = require("mysql").createConnection({ ...DATABASES.MariaDB, database: "drivers" });
  old.query(q, [9], (e, r) => { if (e) throw e; expect("MariaDB, mysql query: 9", [r[0].c], [true]); old.end(); });
})();
