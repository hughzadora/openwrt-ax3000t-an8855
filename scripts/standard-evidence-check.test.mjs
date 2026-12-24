import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkDeliveryGate, coreToolchainContract } from "@rill/standard";
import { assertCandidate, assertCompleteOutcomes, hasExactHeadReviewRecord, requiredOutcomes } from "./standard-evidence.mjs";

const outcome = (status = "PASS", evidence = ["evidence"]) => ({ status, implementation: "implemented", verification: "verified", evidence });
const report = (overrides = {}) => {
  const outcomes = {
    ...Object.fromEntries(requiredOutcomes.map((key) => [key, outcome()])),
    "external-plugin-delivery": outcome(),
    "core-toolchain": outcome(),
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
      coreToolchain: { profiles: [], pins: { ...coreToolchainContract.common } },
      documentation: { readme: "README.md", repositoryIndex: "INDEX.md", authoritativeDocs: ["AGENTS.md"], aboutHeading: "About", acknowledgmentsHeading: "Acknowledgements", languageMirrors: [], tableOfContents: "required", formatChecks: ["format"], linkChecks: ["links"] },
      metrics: { startedAt: "2026-12-23T00:00:00Z", completedAt: null, elapsedMinutes: null, ownerInterventions: 1, retryCount: 0, reworkCount: 0, qualityChecks: { required: rows.length, passed: rows.length - skipped, failed: 0, skipped }, acceptedFeatures: 1, maintenanceBurden: "low" }
    },
    outcomes
  };
};

test("draft allows only the two external UNVERIFIED outcomes", () => {
  const input = report();
  assert.deepEqual(checkDeliveryGate(input, requiredOutcomes, "draft").pending.sort(), ["independent-review", "hosted-ci"].sort());
});

test("draft rejects unverified local outcomes including rebuild structure", () => {
  for (const key of ["rebuild-structure", "core-toolchain", "build-release-preservation"]) {
    const input = report({ [key]: outcome("UNVERIFIED") });
    assert.throws(() => checkDeliveryGate(input, requiredOutcomes, "draft"), /Unverified or blocked/);
  }
});

test("acceptance rejects unresolved review and hosted CI", () => {
  const input = report();
  assert.throws(() => checkDeliveryGate(input, requiredOutcomes, "acceptance"));
});

test("acceptance passes only when every outcome passes", () => {
  const input = report({ "external-plugin-delivery": outcome(), "independent-review": outcome(), "hosted-ci": outcome() });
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

test("independent review must be a GitHub approval from another user on exact SHA", () => {
  const head = "a".repeat(40);
  const review = (state, login, commit_id, submitted_at) => ({ state, user: { login }, commit_id, submitted_at });
  assert.equal(hasExactHeadReviewRecord([review("APPROVED", "reviewer", head, "2026-12-23T10:00:00Z")], "author", head), true);
  assert.equal(hasExactHeadReviewRecord([review("APPROVED", "reviewer", "b".repeat(40), "2026-12-23T10:00:00Z")], "author", head), false);
  assert.equal(hasExactHeadReviewRecord([review("APPROVED", "author", head, "2026-12-23T10:00:00Z")], "author", head), false);
  assert.equal(hasExactHeadReviewRecord([review("COMMENTED", "reviewer", head, "2026-12-23T10:00:00Z")], "author", head), false);
  assert.equal(hasExactHeadReviewRecord([
    review("APPROVED", "reviewer", head, "2026-12-23T10:00:00Z"),
    review("CHANGES_REQUESTED", "reviewer", head, "2026-12-23T11:00:00Z")
  ], "author", head), false);
  assert.equal(hasExactHeadReviewRecord([], "author", head), false);
});

test("acceptance runs from trusted review files without any token", () => {
  const directory = mkdtempSync(join(tmpdir(), "rill-acceptance-"));
  const head = "c".repeat(40);
  const write = (name, value) => {
    const path = join(directory, name);
    writeFileSync(path, JSON.stringify(value));
    return path;
  };
  const run = (pull, reviews, prereqs = [{ name: "gates", conclusion: "SUCCESS" }, { name: "commit-policy", conclusion: "SUCCESS" }], stage = "draft") => spawnSync("bun", ["scripts/standard-acceptance.mjs", write("evidence.json", report()), "owner/repo", "7", head, stage], {
    encoding: "utf8",
    env: {
      PATH: process.env.PATH,
      GITHUB_TOKEN: "",
      CI_PREREQUISITES_FILE: write("prereqs.json", prereqs),
      PULL_JSON: write("pull.json", pull),
      REVIEWS_JSON: write("reviews.json", reviews)
    }
  });
  const review = (login) => ({ state: "APPROVED", user: { login }, commit_id: head, submitted_at: "2026-12-23T10:00:00Z" });
  try {
    const passed = run({ head: { sha: head } }, [[review("reviewer")]]);
    assert.equal(passed.status, 0, passed.stderr);
    assert.match(passed.stdout, /draft for .*accepted=false, pending=none/);
    const moved = run({ head: { sha: "d".repeat(40) } }, [[review("reviewer")]]);
    assert.notEqual(moved.status, 0);
    assert.match(moved.stderr, /head changed/);
    const failedPrereq = run({ head: { sha: head } }, [[review("reviewer")]], [{ name: "gates", conclusion: "FAILURE" }], "acceptance");
    assert.notEqual(failedPrereq.status, 0);
    assert.match(failedPrereq.stderr, /Unverified or blocked: hosted-ci/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("Rill commitlint rejects ignored-message bypasses and accepts valid messages", () => {
  const directory = mkdtempSync(join(tmpdir(), "rill-commitlint-"));
  const messageFile = join(directory, "message.txt");
  const run = (message) => {
    writeFileSync(messageFile, message);
    return spawnSync("bunx", ["--no-install", "commitlint", "--strict", "--config", "commitlint.config.mjs", "--edit", messageFile], { encoding: "utf8" });
  };
  const runHook = (message) => {
    writeFileSync(messageFile, message);
    return spawnSync(".githooks/commit-msg", [messageFile], { encoding: "utf8" });
  };
  try {
    assert.equal(run("docs: valid\n\nWhy: reason\n\nHow: implementation\n").status, 0);
    assert.notEqual(run("Merge pull request #1 from topic\n").status, 0);
    assert.notEqual(run("docs: invalid\n\nWhy: reason\n").status, 0);
    assert.notEqual(run("not a conventional header\n\nWhy: reason\n\nHow: implementation\n").status, 0);
    assert.notEqual(run("# comment line\nnot a conventional header\n").status, 0);
    assert.notEqual(runHook("").status, 0);
    assert.notEqual(runHook("# only a comment\n").status, 0);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
