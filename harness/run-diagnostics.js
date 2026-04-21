// Diagnostics message renderer.
//
// Exercises `formatBalanceMessages` against every corpus file and prints
// what the user would see in VS Code's Problems panel. Files with balanced
// braces/brackets produce no output. Mostly useful as a visual spot-check
// when tuning the message wording.
//
// Usage: node run-diagnostics.js

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CORPUS = path.join(__dirname, "corpus");

const SCANNER = path.join(ROOT, "extension", "dist", "lib", "scanner.js");
const FORMAT = path.join(ROOT, "extension", "dist", "lib", "diagnostics-format.js");
for (const p of [SCANNER, FORMAT]) {
  if (!fs.existsSync(p)) {
    console.error(`Missing bundle: ${p}. Run \`cd extension && npm run build\` first.`);
    process.exit(2);
  }
}
const { scan } = await import(`file://${SCANNER}`);
const { formatBalanceMessages } = await import(`file://${FORMAT}`);

const files = fs.readdirSync(CORPUS).filter((f) => f.endsWith(".tcl")).sort();

console.log("\x1b[1m\x1b[97m══ Diagnostics preview ══\x1b[0m\n");

let flaggedFiles = 0;
for (const name of files) {
  const text = fs.readFileSync(path.join(CORPUS, name), "utf8");
  const result = scan(text);
  const msgs = formatBalanceMessages(result);
  if (msgs.length === 0) {
    console.log(`  \x1b[90m○ ${name}  (clean)\x1b[0m`);
    continue;
  }
  flaggedFiles++;
  console.log(`  \x1b[33m⚠ ${name}\x1b[0m`);
  for (const m of msgs) console.log(`      ${m}`);
}

console.log(`\n\x1b[1m${files.length} files scanned — ${flaggedFiles} flagged\x1b[0m`);
