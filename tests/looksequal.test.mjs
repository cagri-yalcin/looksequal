import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compare, fits, front, long, parse } from "../site/equal.js";

const who = (stored, sent, answer = "yes") => compare(stored, parse(sent)).filter((r) => r.answer === answer).map((r) => r.id).join(" ");

test("a number", () => {
  assert.equal(who("9f3a", "9"), "mysql mariadb php7");
  assert.equal(who("abc", "0"), "mysql mariadb php7");
  assert.equal(who("abc", "0", "error"), "postgres php-hash");
  assert.equal(who("", "0"), "mysql mariadb php7 js");
  assert.equal(who("7", "7"), "mysql mariadb sqlite php7 php8 js");
  assert.equal(who("7", "7.0"), "mysql mariadb php7 php8 js");
  assert.equal(who("7.0", "7.0"), "mysql mariadb sqlite php7 php8 js");
});

test("a text", () => {
  assert.equal(who("0e12345", '"0e99999"'), "php7 php8");
  assert.equal(who("7", '"7 "'), "mariadb php8");
  assert.equal(who("abc", '"ABC"'), "mysql mariadb");
  assert.equal(who("abc", '"abc"').split(" ").length, 12);
  assert.equal(who("9e999", '"8e999"'), "");
});

test("true, false and null", () => {
  assert.equal(who("abc", "true"), "php7 php8");
  assert.equal(who("abc", "false"), "mysql mariadb");
  assert.equal(who("1", "true"), "mysql mariadb sqlite php7 php8 js");
  assert.equal(who("", "null"), "php7 php8");
  assert.equal(who("abc", "null"), "");
});

test("small parts", () => {
  assert.deepEqual([" 12abc", "abc", "1e3x", "-.5", "+", "0x10"].map(front), [12, 0, 1000, -0.5, 0, 0]);
  for (const bad of ["", "abc", "01", "1e3", '"a', "{}", "'a'"]) assert.equal(parse(bad), null, bad);
  assert.equal(fits(parse("0")), 408);
  assert.ok(long("1234567890123456", parse("1")));
});

test("the command line", () => {
  const cli = (...a) => spawnSync(process.execPath, [fileURLToPath(new URL("../bin/looksequal.mjs", import.meta.url)), ...a], { encoding: "utf8" });
  assert.equal(cli("9f3a", "9").status, 1);
  assert.equal(cli("9f3a", '"9f3b"').status, 0);
  assert.equal(cli("-5x", "-5", "--json").status, 1);
  assert.equal(JSON.parse(cli("9f3a", "9", "--json").stdout).ways.length, 12);
  for (const bad of [[], ["a"], ["a", "b"], ["a", "1", "2"]]) assert.equal(cli(...bad).status, 2, bad.join());
});
