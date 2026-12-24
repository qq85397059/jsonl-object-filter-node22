// JSONL object filter (Node 22, standard library only).
//
// Grader mode (no argument): read the only .in file in the input
// directory (/input, or $MAKEFUN_INPUT_DIR) and write the passing
// lines to the same-named .out file in the output directory
// (/output, or $MAKEFUN_OUTPUT_DIR). The output file is always
// written, even when no line passes. Brief mode (one argument):
// read that file and write the passing lines to standard output.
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
const LF_BUFFER = Buffer.from([LF]);

// Strict UTF-8: a line that is not valid UTF-8 is not valid JSON
// text and is dropped, never repaired with replacement characters.
// ignoreBOM keeps a leading byte-order mark as U+FEFF, which is not
// JSON white space, so such a line is dropped rather than forgiven.
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

// JSON white space inside a line (the LF itself is the line end).
function isJsonWhitespace(byte: number): boolean {
  return byte === 0x20 || byte === 0x09 || byte === 0x0d;
}

function isObjectLine(line: Buffer): boolean {
  // Fast gate: after JSON white space, an object line must open with
  // "{" and close with "}". This only skips lines that cannot pass;
  // JSON.parse still decides every line that gets through.
  let first = 0;
  while (first < line.length && isJsonWhitespace(line[first])) first++;
  if (first >= line.length || line[first] !== 0x7b) return false;
  let last = line.length - 1;
  while (last > first && isJsonWhitespace(line[last])) last--;
  if (line[last] !== 0x7d) return false;
  let value: unknown;
  try {
    value = JSON.parse(decoder.decode(line));
  } catch {
    return false;
  }
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function filterJsonl(data: Buffer): Buffer {
  const kept: Buffer[] = [];
  let start = 0;
  while (start < data.length) {
    const nl = data.indexOf(LF, start);
    const end = nl === -1 ? data.length : nl;
    const line = data.subarray(start, end);
    if (isObjectLine(line)) {
      kept.push(line, LF_BUFFER);
    }
    if (nl === -1) break;
    start = nl + 1;
  }
  return Buffer.concat(kept);
}

function main(): void {
  const argPath = process.argv[2];
  if (argPath) {
    process.stdout.write(filterJsonl(readFileSync(argPath)));
    return;
  }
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
