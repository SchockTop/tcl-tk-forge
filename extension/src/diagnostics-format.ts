// Pure message formatting for balance diagnostics. Separated from
// `diagnostics.ts` so the harness can import this module without loading the
// `vscode` runtime.

import type { ScanResult } from "./scanner";

export function formatBalanceMessages(result: ScanResult): string[] {
  const msgs: string[] = [];
  const n = result.braceImbalance;
  const m = result.bracketImbalance;
  if (n > 0) msgs.push(`Unclosed brace${n === 1 ? "" : "s"}: ${n} more '{' than '}' at end of file.`);
  else if (n < 0) msgs.push(`Extra closing brace${n === -1 ? "" : "s"}: ${-n} more '}' than '{' in file.`);
  if (m > 0) msgs.push(`Unclosed bracket${m === 1 ? "" : "s"}: ${m} more '[' than ']' at end of file.`);
  else if (m < 0) msgs.push(`Extra closing bracket${m === -1 ? "" : "s"}: ${-m} more ']' than '[' in file.`);
  return msgs;
}
