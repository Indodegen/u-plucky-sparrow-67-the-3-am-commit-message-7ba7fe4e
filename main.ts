// The 3 AM Commit Message — entry program.
// Reads entry.txt next to this file, validates it against the gate
// (UTF-8, 1-200 chars, not whitespace-only, exactly one line, no
// control/invisible characters), and writes it to
// $MAKEFUN_OUTPUT_DIR/entry.txt (or /output/entry.txt when unset).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "entry.txt");

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

let raw: Buffer;
try {
  raw = readFileSync(sourcePath);
} catch {
  fail(`cannot read ${sourcePath}`);
}

// Strict UTF-8 decode: TextDecoder with fatal:true rejects bad bytes.
let text: string;
try {
  text = new TextDecoder("utf-8", { fatal: true }).decode(raw);
} catch {
  fail("entry.txt is not valid UTF-8");
}

// Reject control characters (C0, DEL) and invisible format characters.
// No exception for newline: the gate requires exactly one line, so a
// line break is forbidden here too (the one-line check below stays as
// a second layer with its own message).
for (const ch of text) {
  const code = ch.codePointAt(0)!;
  if (
    code < 0x20 ||
    code === 0x7f ||
    code === 0x200b ||
    code === 0x200c ||
    code === 0x200d ||
    code === 0xfeff
  ) {
    fail(
      `entry.txt contains a forbidden character U+${code
        .toString(16)
        .toUpperCase()
        .padStart(4, "0")}`,
    );
  }
}

// Exactly one line: no line breaks at all (a trailing newline would make
// a second empty line, so entry.txt is written without one).
if (text.includes("\n") || text.includes("\r")) {
  fail("entry.txt must be exactly one line");
}

const chars = [...text].length;
if (chars < 1 || chars > 200) {
  fail(`entry.txt must be 1-200 characters, got ${chars}`);
}
if (text.trim().length === 0) {
  fail("entry.txt must not be only whitespace");
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const outPath = join(outDir, "entry.txt");
mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, text, "utf-8");
console.log(
  `wrote ${outPath}: ${chars} characters, ${Buffer.byteLength(text, "utf-8")} bytes`,
);
