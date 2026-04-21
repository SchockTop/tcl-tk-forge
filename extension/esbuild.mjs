import { build, context } from "esbuild";

const extensionOpts = {
  entryPoints: ["src/extension.ts"],
  bundle: true,
  outfile: "dist/extension.js",
  platform: "node",
  target: "node18",
  format: "cjs",
  external: ["vscode"],
  sourcemap: true,
  logLevel: "info",
};

// Separate bundle exposing just the scanner + index + builtin data for the
// test harness. No `vscode` imports are reachable from these entry points.
const libOpts = {
  entryPoints: {
    scanner: "src/scanner.ts",
    index: "src/index.ts",
    builtins: "src/data/builtins.ts",
    "diagnostics-format": "src/diagnostics-format.ts",
  },
  bundle: true,
  outdir: "dist/lib",
  platform: "node",
  target: "node18",
  format: "cjs",
  sourcemap: true,
  logLevel: "info",
};

if (process.argv.includes("--watch")) {
  const ctx1 = await context(extensionOpts);
  const ctx2 = await context(libOpts);
  await Promise.all([ctx1.watch(), ctx2.watch()]);
} else {
  await Promise.all([build(extensionOpts), build(libOpts)]);
}
