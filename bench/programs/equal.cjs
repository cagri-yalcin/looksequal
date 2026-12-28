for (const line of require("fs").readFileSync(0, "utf8").trim().split("\n")) {
  const [stored, sent] = JSON.parse(line);
  console.log(stored == sent ? "yes" : "no", stored === sent ? "yes" : "no");
}
