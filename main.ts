// JSONL object filter (Node 22, standard library only).
//
// Grader mode (no argument): read the only .in file in the input
// directory (/input, or $MAKEFUN_INPUT_DIR) and write the passing
// lines to the same-named .out file in the output directory
// (/output, or $MAKEFUN_OUTPUT_DIR). The output file is always
// written, even when no line passes.
//
// A line ends at an LF byte (0x0A) and nowhere else: a CR is a byte
// of its line, and a last line with no LF after it is still a line.
// A line passes when the whole line parses, per RFC 8259, as a
// single JSON value whose top level is an object. Passing lines are
// written byte for byte as read, each followed by one LF; every
// other line (arrays, strings, numbers, booleans, null, malformed
// JSON, blank or whitespace-only lines) is dropped.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LF = 0x0a;

function filterJsonl(data: Buffer): Buffer {
  const kept: Buffer[] = [];
  let start = 0;
  while (start < data.length) {
    const nl = data.indexOf(LF, start);
    const end = nl === -1 ? data.length : nl;
    const line = data.subarray(start, end);
    let value: unknown;
    let ok = true;
    try {
      value = JSON.parse(line.toString("utf8"));
    } catch {
      ok = false;
    }
    if (
      ok &&
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value)
    ) {
      kept.push(line, Buffer.from([LF]));
    }
    if (nl === -1) break;
    start = nl + 1;
  }
  return Buffer.concat(kept);
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outputDir, { recursive: true });
  const inputs = readdirSync(inputDir)
    .filter((name) => name.endsWith(".in"))
    .sort();
  for (const name of inputs) {
    const data = readFileSync(join(inputDir, name));
    const outName = name.slice(0, -".in".length) + ".out";
    writeFileSync(join(outputDir, outName), filterJsonl(data));
  }
}

main();
