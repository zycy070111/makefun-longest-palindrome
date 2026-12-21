// Longest palindromic substring length for each input line.
//
// The grader mounts one case at /input/<id>.in and reads the answers from
// /output/<id>.out (grade-local --driver process passes those directories as
// MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR instead). Input is printable ASCII,
// every line ends with LF, and empty lines are real lines whose answer is 0.
//
// Manacher's algorithm, run separately for odd and even centres directly on
// the line's bytes. Keeping the two parities apart needs no separator or
// sentinel characters, so lines containing ^, # or $ cannot confuse it, and
// it is linear in the line length even for 5,000 identical characters.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// One scratch buffer reused for every line (grown to the longest line seen),
// so a 20,000-line case does not allocate two radius arrays per line. Each
// pass writes radius[i] before anything reads it, so stale values from a
// previous line are never used.
let scratch = new Int32Array(0);

function longestPalindrome(data: Buffer, start: number, end: number): number {
  const n = end - start;
  if (n <= 1) return n;
  if (scratch.length < n) scratch = new Int32Array(n);
  let best = 1;

  // Odd lengths: radius[i] = number of palindromes centred at i, so the
  // longest odd palindrome centred there has length 2 * radius[i] - 1.
  const odd = scratch;
  let left = 0;
  let right = -1;
  for (let i = 0; i < n; i++) {
    let k = i > right ? 1 : Math.min(odd[left + right - i], right - i + 1);
    while (
      i - k >= 0 &&
      i + k < n &&
      data[start + i - k] === data[start + i + k]
    ) {
      k++;
    }
    odd[i] = k;
    if (2 * k - 1 > best) best = 2 * k - 1;
    if (i + k - 1 > right) {
      left = i - k + 1;
      right = i + k - 1;
    }
  }

  if (best === n) return best; // the whole line is already a palindrome

  // Even lengths: radius[i] = radius of the longest palindrome centred
  // between i - 1 and i, so its length is 2 * radius[i].
  const even = scratch;
  left = 0;
  right = -1;
  for (let i = 0; i < n; i++) {
    let k = i > right ? 0 : Math.min(even[left + right - i + 1], right - i + 1);
    while (
      i - k - 1 >= 0 &&
      i + k < n &&
      data[start + i - k - 1] === data[start + i + k]
    ) {
      k++;
    }
    even[i] = k;
    if (2 * k > best) best = 2 * k;
    if (i + k - 1 > right) {
      left = i - k;
      right = i + k - 1;
    }
  }

  return best;
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
if (!inputName) throw new Error(`no .in file in ${inputDir}`);
const data = readFileSync(join(inputDir, inputName));

const answers: string[] = [];
let lineStart = 0;
for (let i = 0; i < data.length; i++) {
  if (data[i] === 10) {
    // LF ends a line; the piece after the final LF is not a line, and this
    // loop never emits it because no further LF follows it.
    answers.push(String(longestPalindrome(data, lineStart, i)));
    lineStart = i + 1;
  }
}
if (lineStart < data.length) {
  // Defensive only: the rules promise an LF after the last line too.
  answers.push(String(longestPalindrome(data, lineStart, data.length)));
}

mkdirSync(outputDir, { recursive: true });
const outputName = inputName.slice(0, -".in".length) + ".out";
writeFileSync(
  join(outputDir, outputName),
  answers.length ? answers.join("\n") + "\n" : "",
);
