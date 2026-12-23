import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkDeliveryGate } from "@rill/standard";
import { assertCandidate, assertCompleteOutcomes, hasExactHeadReviewRecord, requiredOutcomes } from "./standard-evidence.mjs";

const outcome = (status = "PASS", evidence = ["evidence"]) => ({ status, implementation: "implemented", verification: "verified", evidence });
const report = (overrides = {}) => {
  const outcomes = {
    ...Object.fromEntries(requiredOutcomes.map((key) => [key, outcome()])),
    "independent-review": outcome("UNVERIFIED"),
    "hosted-ci": outcome("UNVERIFIED"),
    ...overrides
  };
  const rows = Object.values(outcomes);
  const skipped = rows.filter((row) => row.status !== "PASS").length;
  return {
    candidate: "test-candidate",
    contract: {
      commitPolicy: { style: "conventional-commits", configPath: "commitlint.config.mjs", requiredBodySections: ["Why", "How"], hookEnforcement: "hook", hostedEnforcement: "CI" },
      documentation: { readme: "README.md", repositoryIndex: "INDEX.md", authoritativeDocs: ["AGENTS.md"], tableOfContents: "required", formatChecks: ["format"], linkChecks: ["links"] },
      metrics: { startedAt: "2026-12-23T00:00:00Z", completedAt: null, elapsedMinutes: null, ownerInterventions: 1, retryCount: 0, reworkCount: 0, qualityChecks: { required: rows.length, passed: rows.length - skipped, failed: 0, skipped }, acceptedFeatures: 1, maintenanceBurden: "low" }
    },
    outcomes
  };
};

test("draft allows only the three external UNVERIFIED outcomes", () => {
  const input = report();
  assert.deepEqual(checkDeliveryGate(input, requiredOutcomes, "draft").pending.sort(), ["independent-review", "hosted-ci"].sort());
});

test("acceptance rejects unresolved review and hosted CI", () => {
  const input = report();
  assert.throws(() => checkDeliveryGate(input, requiredOutcomes, "acceptance"));
});

test("acceptance passes only when every outcome passes", () => {
  const input = report({ "independent-review": outcome(), "hosted-ci": outcome() });
  const result = checkDeliveryGate(input, requiredOutcomes, "acceptance");
  assert.equal(result.accepted, true);
  assert.deepEqual(result.pending, []);
});

test("adapter rejects missing and extra outcomes", () => {
  const missing = report();
  delete missing.outcomes[requiredOutcomes[0]];
  assert.throws(() => assertCompleteOutcomes(missing), /complete required outcome list/);
  const extra = report({ unexpected: outcome() });
  assert.throws(() => assertCompleteOutcomes(extra), /complete required outcome list/);
  assert.throws(() => checkDeliveryGate(missing, [...Object.keys(missing.outcomes), "missing"], "draft"));
});

test("draft rejects skipped, failed, and empty-evidence rows", () => {
  for (const bad of [outcome("SKIPPED"), outcome("FAILED"), outcome("PASS", [])]) {
    const input = report({ [requiredOutcomes[0]]: bad });
    assert.throws(() => checkDeliveryGate(input, requiredOutcomes, "draft"));
  }
});

test("gate rejects stale candidate identity", () => {
  const input = report();
  assert.throws(() => assertCandidate(input, "current-head"), /Stale candidate evidence/);
});

test("gate rejects inconsistent totals", () => {
  const input = report();
  input.contract.metrics.qualityChecks.required += 1;
  assert.throws(() => checkDeliveryGate(input, requiredOutcomes, "draft"));
});

test("independent review record must match the exact candidate SHA", () => {
  const head = "a".repeat(40);
  assert.equal(hasExactHeadReviewRecord(`<!-- independent-review: PASS ${head} -->`, head), true);
  assert.equal(hasExactHeadReviewRecord(`<!-- independent-review: PASS ${"b".repeat(40)} -->`, head), false);
  assert.equal(hasExactHeadReviewRecord("No review record", head), false);
});

test("Rill commitlint rejects ignored-message bypasses and accepts valid messages", () => {
  const directory = mkdtempSync(join(tmpdir(), "rill-commitlint-"));
  const messageFile = join(directory, "message.txt");
  const run = (message) => {
    writeFileSync(messageFile, message);
    return spawnSync("./node_modules/.bin/commitlint", ["--strict", "--config", "commitlint.config.mjs", "--edit", messageFile], { encoding: "utf8" });
  };
  try {
    assert.equal(run("docs: valid\n\nWhy: reason\n\nHow: implementation\n").status, 0);
    assert.notEqual(run("Merge pull request #1 from topic\n").status, 0);
    assert.notEqual(run("docs: invalid\n\nWhy: reason\n").status, 0);
    assert.notEqual(run("not a conventional header\n\nWhy: reason\n\nHow: implementation\n").status, 0);
    assert.notEqual(run("# comment line\nnot a conventional header\n").status, 0);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
