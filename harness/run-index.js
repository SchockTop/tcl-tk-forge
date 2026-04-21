// Integration test for the WorkspaceIndex.
//
// Simulates a two-file workspace and checks that go-to-definition and
// workspace-symbol search resolve correctly across files, including
// qualified vs. unqualified lookups.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const LIB = path.join(ROOT, "extension", "dist", "lib", "index.js");

const { WorkspaceIndex } = await import(`file://${LIB}`);

const index = new WorkspaceIndex();

index.setFile(
  "/fake/lib/utils.tcl",
  `namespace eval ::util {
    proc format-date {t} {
        return [clock format $t]
    }

    proc join-path {base rel} {
        return "$base/$rel"
    }
}
`
);

index.setFile(
  "/fake/app.tcl",
  `package require Tcl 8.6
source lib/utils.tcl

namespace eval ::app {
    proc main {} {
        set now [::util::format-date [clock seconds]]
        puts $now
    }
}

proc greet {} { puts hi }
`
);

let pass = 0;
let fail = 0;

function check(label, cond, detail = "") {
  if (cond) {
    pass++;
    console.log(`  \x1b[32m✔\x1b[0m ${label}`);
  } else {
    fail++;
    console.log(`  \x1b[31m✘\x1b[0m ${label} ${detail}`);
  }
}

console.log("\x1b[1m\x1b[97m══ WorkspaceIndex integration ══\x1b[0m\n");

// 1. Qualified lookup: ::util::format-date
{
  const hits = index.findProc("::util::format-date");
  check(
    "findProc(::util::format-date) returns exactly one hit",
    hits.length === 1,
    `got ${hits.length}`
  );
  if (hits.length === 1) {
    check(
      "hit resolves to utils.tcl",
      hits[0].file.path === "/fake/lib/utils.tcl"
    );
    check("hit is kind=proc", hits[0].sym.kind === "proc");
  }
}

// 2. Unqualified tail lookup: "format-date" should find ::util::format-date
{
  const hits = index.findProc("format-date");
  check(
    "findProc(format-date) resolves via tail to ::util::format-date",
    hits.some((h) => h.sym.name === "::util::format-date")
  );
}

// 3. Global-scope proc: "greet"
{
  const hits = index.findProc("greet");
  check("findProc(greet) finds the top-level proc", hits.length === 1);
  if (hits.length === 1) {
    check("greet file is app.tcl", hits[0].file.path === "/fake/app.tcl");
    check(
      "greet container is empty (global)",
      hits[0].sym.container === ""
    );
  }
}

// 4. Workspace search: "join"
{
  const hits = index.searchSymbols("join");
  check(
    "searchSymbols(join) finds ::util::join-path",
    hits.some((h) => h.sym.name === "::util::join-path")
  );
}

// 5. Nonexistent proc
{
  const hits = index.findProc("does-not-exist");
  check("findProc(does-not-exist) returns empty", hits.length === 0);
}

// 6. File deletion removes its symbols
{
  index.deleteFile("/fake/lib/utils.tcl");
  const hits = index.findProc("::util::format-date");
  check(
    "after deleteFile, ::util::format-date is gone",
    hits.length === 0
  );
}

console.log(
  `\n\x1b[1m${pass + fail} checks  —  ${pass} passed, ${fail} failed\x1b[0m`
);
process.exit(fail === 0 ? 0 : 1);
