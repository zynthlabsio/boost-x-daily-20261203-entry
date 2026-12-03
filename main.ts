// Boost-X daily entry bot — boost-x-daily-20261203-0800 edition.
//
// How the boost-x mechanic works, in short: during the daily window the
// @makefunai account publishes a set of "pool" posts on X. Participants
// back the entries they like by publishing quote posts of their own, and
// every quote post URL is collected into this repository's POSTS.json
// file. When the round is graded, this program runs inside a sandbox
// and has exactly one job: prove that each collected quote post URL is
// a well-formed X status link, announce the verdicts one by one, and
// hand POSTS.json over to the grader completely untouched.
//
// The sandbox contract this program has to respect:
//   * The directory holding the program (MAKEFUN_BOT_DIR, usually /bot)
//     is mounted read-only; nothing may be created or modified there.
//   * MAKEFUN_OUTPUT_DIR is the single writable location, and it is
//     where the grader picks up the deliverable, so POSTS.json is
//     mirrored into it with file mode 0644.
//   * The exit code is 0 only when every quote post checks out. A
//     single malformed link fails the whole run on purpose, because a
//     broken quote post would invalidate the entry anyway.

import { chmodSync, copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Both directories arrive through the environment, injected by the
// grading harness. The fallbacks mirror the production mount points so
// the program still behaves sensibly when somebody launches it by hand
// outside the sandbox.
const entryHome = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const deliveryDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The data file that travels with this entry. It sits next to main.ts
// inside the read-only bot directory and is mirrored, byte for byte,
// into the delivery directory once the audit below has passed.
const LEDGER_NAME = "POSTS.json";

// Shape of the JSON document stored in the ledger: a single object
// whose "posts" property lists the quote post URLs that were gathered
// for this round.
interface QuoteLedger {
  posts: string[];
}

// Loads and parses the quote ledger from disk. A missing file, broken
// JSON, or an unexpected document shape raises an error here, and the
// top-level runner at the bottom of this file converts that failure
// into a non-zero exit code.
function loadQuoteLedger(ledgerPath: string): QuoteLedger {
  const rawText = readFileSync(ledgerPath, "utf8");
  const parsed = JSON.parse(rawText) as Partial<QuoteLedger> | null;
  if (parsed === null || !Array.isArray(parsed.posts)) {
    throw new Error("POSTS.json does not contain a posts array");
  }
  const urls = parsed.posts.filter(
    (item): item is string => typeof item === "string",
  );
  return { posts: urls };
}

// A quote post only counts when its URL follows the canonical X status
// layout: the https scheme, the x.com host, one handle segment, the
// literal word "status", and a purely numeric status id at the end. The
// pattern below captures the handle and the id so the report can name
// each post by the identifier the platform itself assigned to it.
const STATUS_URL_PATTERN =
  /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

// Outcome of inspecting one candidate URL. When the link turns out to
// be well-formed, the verdict carries the extracted status id; when it
// does not, the verdict remembers the original text instead, so the
// failure stays traceable in the run log.
interface Verdict {
  ok: boolean;
  label: string;
}

// Inspects a single candidate URL and decides whether it is a genuine
// quote post link. Anything that deviates from the canonical layout —
// a different host, a missing id, extra path segments, stray query
// strings — is rejected here.
function inspectQuoteUrl(candidate: string): Verdict {
  const match = STATUS_URL_PATTERN.exec(candidate.trim());
  if (match === null) {
    return { ok: false, label: candidate };
  }
  return { ok: true, label: match[2] };
}

// Walks the whole ledger, prints one verdict line per quote post, and
// returns how many entries were seen and how many of them passed. The
// per-post line format is part of the grading contract, so the valid
// lines must read exactly "post <id>: valid".
function auditQuotes(urls: string[]): { seen: number; passed: number } {
  let passed = 0;
  for (const url of urls) {
    const verdict = inspectQuoteUrl(url);
    if (verdict.ok) {
      passed += 1;
      console.log(`post ${verdict.label}: valid`);
    } else {
      console.log(`post ${verdict.label}: invalid`);
    }
  }
  return { seen: urls.length, passed };
}

// Mirrors the ledger into the delivery directory. The copy is made
// first and the permissions are normalised afterwards, because the
// source file sits on a read-only mount whose mode must not leak into
// the deliverable: the grader expects a plain readable file, 0644.
function mirrorLedger(sourcePath: string): void {
  mkdirSync(deliveryDir, { recursive: true });
  const targetPath = join(deliveryDir, LEDGER_NAME);
  copyFileSync(sourcePath, targetPath);
  chmodSync(targetPath, 0o644);
}

// Entry point: locate the ledger, audit every quote post it lists,
// print the summary line, mirror the file for the grader, and finally
// translate the outcome into the process exit code. The summary format
// "posts: <total> (<valid> valid)" is the second half of the grading
// contract and must not drift.
function runEntry(): number {
  const ledgerPath = join(entryHome, LEDGER_NAME);
  const ledger = loadQuoteLedger(ledgerPath);
  const outcome = auditQuotes(ledger.posts);
  console.log(`posts: ${outcome.seen} (${outcome.passed} valid)`);
  if (outcome.passed !== outcome.seen) {
    return 1;
  }
  mirrorLedger(ledgerPath);
  return 0;
}

// A thrown error anywhere above — an unreadable ledger, malformed
// JSON, a failed copy — lands in this handler, gets reported on
// stderr, and exits non-zero, so a broken entry can never masquerade
// as a successful grading run.
try {
  process.exitCode = runEntry();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`boost-x entry failed: ${message}`);
  process.exitCode = 1;
}
