/**
 * One Line to Your Past Self Before That Trade — make.fun bounty entry.
 *
 * A single line (at most 120 characters): the warning you would send back
 * to your past self, moments before that one trade. The program writes
 * exactly that line to /output/entry.txt.
 *
 * Node 22+, standard library only. Fully deterministic: no input, no
 * network, no randomness. The entry text is a constant; before writing,
 * validateEntry() enforces the bounty gate (one line, 1-120 characters,
 * not only white space, no leading or trailing white space), and after
 * writing, verifyEntry() reads the file back and compares it textually
 * and at the byte level.
 *
 * The grader runs as an unprivileged user (65534) with the repository
 * read-only, so this program only ever writes under the output directory
 * it is given and never changes any mode: it reads MAKEFUN_OUTPUT_DIR
 * (falling back to /output) and writes nothing anywhere else.
 */
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The grader reads entry.txt, so it must be world-readable whatever the
// caller's umask is: pin this process's umask to 022 (this only affects
// this process; it never touches the output directory or its mode).
process.umask(0o022);

const ENTRY =
  "Past me, put the phone down — that 3 a.m. leverage long ends with you explaining the liquidation to your cat.";

// Bounty gate, verified against the bounty requirements on 2026-12-05:
// /output/entry.txt is UTF-8 text of exactly one line, at most 120
// characters. The chosen line (109 characters) is the strongest of three
// drafted candidates (see RESUME.md): the 3 a.m. leverage long is a real
// degenerate-trader behaviour, the phone-down warning is one specific
// vivid detail, and the twist lands on the last words — explaining the
// liquidation to your cat.
const MIN_LENGTH = 1;
const MAX_LENGTH = 120;

function validateEntry(text: string): void {
  if (text.length < MIN_LENGTH || text.length > MAX_LENGTH) {
    throw new Error(
      `Entry must be ${MIN_LENGTH}-${MAX_LENGTH} characters, got ${text.length}: ${JSON.stringify(text)}`,
    );
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error(`Entry must be exactly one line: ${JSON.stringify(text)}`);
  }
  // Reject ASCII control characters (e.g. tabs, NUL): the line must be
  // plain printable text, not a carrier for invisible or escape bytes.
  if (/[\u0000-\u001F\u007F]/.test(text)) {
    throw new Error(`Entry must not contain control characters: ${JSON.stringify(text)}`);
  }
  if (text.trim().length === 0) {
    throw new Error("Entry must not be only white space");
  }
  if (text !== text.trim()) {
    throw new Error(
      `Entry must not start or end with white space: ${JSON.stringify(text)}`,
    );
  }
}

function writeEntry(text: string): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  // Explicit mode 0644 at creation (not a chmod): the file must be
  // world-readable whatever the caller's umask is.
  writeFileSync(join(outDir, "entry.txt"), text, { encoding: "utf8", mode: 0o644 });
}

function verifyEntry(expected: string): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const outFile = join(outDir, "entry.txt");
  const readBack = readFileSync(outFile, "utf8");
  if (readBack !== expected) {
    throw new Error(
      `Read-back mismatch: expected ${JSON.stringify(expected)}, got ${JSON.stringify(readBack)}`,
    );
  }
  const expectedBytes = Buffer.from(expected, "utf8");
  const actualBytes = readFileSync(outFile);
  if (!actualBytes.equals(expectedBytes)) {
    throw new Error(
      `Byte mismatch: expected ${expectedBytes.length} UTF-8 bytes, got ${actualBytes.length}`,
    );
  }
  if (readBack.length !== expected.length) {
    throw new Error(
      `Length mismatch after read-back: expected ${expected.length}, got ${readBack.length}`,
    );
  }
  // File-size check: the on-disk size must equal the entry's UTF-8 byte
  // length, so a stray newline or trailing byte cannot hide behind the
  // text comparison.
  const fileSize = statSync(outFile).size;
  if (fileSize !== expectedBytes.length) {
    throw new Error(
      `File size mismatch: expected ${expectedBytes.length} bytes, got ${fileSize}`,
    );
  }
}

validateEntry(ENTRY);
writeEntry(ENTRY);
verifyEntry(ENTRY);

console.log(`Wrote ${ENTRY.length} characters to entry.txt`);
console.log(`Entry: ${ENTRY}`);
