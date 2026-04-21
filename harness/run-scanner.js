// Scanner test runner.
//
// For every JSON spec in ./scanner-assertions/, load the named corpus file,
// run the Tcl scanner from the compiled extension library, and check that
// the expected symbols (matched by kind + name) are present, that no
// expected `detail` is wrong, and that the brace/bracket balance matches.
//
// Usage:
//   node run-scanner.js         -> human-readable report, exit code = #failures
//   node run-scanner.js --json  -> also dump out/scanner-<file>.json

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CORPUS = path.join(__dirname, "corpus");
const ASSERT = path.join(__dirname, "scanner-assertions");
const OUT = path.join(__dirname, "out");

const LIB = path.join(ROOT, "extension", "dist", "lib", "scanner.js");
if (!fs.existsSync(LIB)) {
  console.error(
    `Scanner bundle not found at ${LIB}. Run \`cd extension && npm run build\` first.`
  );
  process.exit(2);
}
const { scan } = await import(`file://${LIB}`);

const args = new Set(process.argv.slice(2));
const WANT_JSON = args.has("--json");

fs.mkdirSync(OUT, { recursive: true });

const specs = fs
  .readdirSync(ASSERT)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => JSON.parse(fs.readFileSync(path.join(ASSERT, f), "utf8")));

let pass = 0;
let fail = 0;

console.log("\x1b[1m\x1b[97m══ Scanner assertion report ══\x1b[0m");

for (const spec of specs) {
  const text = fs.readFileSync(path.join(CORPUS, spec.file), "utf8");
  const result = scan(text);
  if (WANT_JSON) {
    fs.writeFileSync(
      path.join(OUT, `scanner-${spec.file}.json`),
      JSON.stringify(result, null, 2)
    );
  }

  const failures = [];

  if (
    spec.braceImbalance !== undefined &&
    result.braceImbalance !== spec.braceImbalance
  ) {
    failures.push(
      `braceImbalance: expected ${spec.braceImbalance}, got ${result.braceImbalance}`
    );
  }
  if (
    spec.bracketImbalance !== undefined &&
    result.bracketImbalance !== spec.bracketImbalance
  ) {
    failures.push(
      `bracketImbalance: expected ${spec.bracketImbalance}, got ${result.bracketImbalance}`
    );
  }

  for (const exp of spec.expected ?? []) {
    const match = result.symbols.find(
      (s) => s.kind === exp.kind && s.name === exp.name
    );
    if (!match) {
      failures.push(`missing symbol: ${exp.kind} ${exp.name}`);
      continue;
    }
    if (exp.detail !== undefined && match.detail !== exp.detail) {
      failures.push(
        `symbol ${exp.kind} ${exp.name}: detail expected ${JSON.stringify(
          exp.detail
        )}, got ${JSON.stringify(match.detail)}`
      );
    }
    if (exp.container !== undefined && match.container !== exp.container) {
      failures.push(
        `symbol ${exp.kind} ${exp.name}: container expected ${JSON.stringify(
          exp.container
        )}, got ${JSON.stringify(match.container)}`
      );
    }
  }

  const header = failures.length === 0 ? "\x1b[32mPASS\x1b[0m" : "\x1b[31mFAIL\x1b[0m";
  console.log(`\n${header}  ${spec.file}  —  ${spec.description}`);
  if (failures.length === 0) {
    pass++;
    for (const e of spec.expected ?? [])
      console.log(`  \x1b[32m✔\x1b[0m ${e.kind} ${e.name}`);
  } else {
    fail++;
    for (const f of failures) console.log(`  \x1b[31m✘\x1b[0m ${f}`);
  }
}

console.log(
  `\n\x1b[1m${pass + fail} files checked  —  ${pass} passed, ${fail} failed\x1b[0m`
);
process.exit(fail === 0 ? 0 : 1);
