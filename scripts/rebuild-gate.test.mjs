import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const script = resolve("scripts/rebuild-gate.mjs");
const gitEnvironment = {
  ...process.env,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_SYSTEM: "/dev/null",
  GIT_AUTHOR_NAME: "Rebuild Test",
  GIT_AUTHOR_EMAIL: "rebuild@example.invalid",
  GIT_COMMITTER_NAME: "Rebuild Test",
  GIT_COMMITTER_EMAIL: "rebuild@example.invalid"
};

function git(directory, args) {
  return execFileSync("git", ["-C", directory, "-c", "commit.gpgsign=false", ...args], {
    encoding: "utf8",
    env: gitEnvironment
  }).trim();
}

function commit(directory, message) {
  git(directory, ["add", "-A"]);
  git(directory, ["commit", "-q", "-m", message]);
  return git(directory, ["rev-parse", "HEAD"]);
}

function makeFixture() {
  const directory = mkdtempSync(join(tmpdir(), "rill-rebuild-gate-"));
  git(directory, ["init", "-q"]);
  writeFileSync(join(directory, "keep.txt"), "retained legacy file\n");
  writeFileSync(join(directory, "replace.txt"), "legacy replacement\n");
  writeFileSync(join(directory, "remove.txt"), "legacy removed file\n");
  writeFileSync(join(directory, "move-old.txt"), "legacy moved payload\n");
  const baseline = commit(directory, "baseline");

  writeFileSync(join(directory, "replace.txt"), "rewritten replacement\n");
  writeFileSync(join(directory, "move-new.txt"), "rewritten moved payload\n");
  unlinkSync(join(directory, "move-old.txt"));
  unlinkSync(join(directory, "remove.txt"));
  writeFileSync(join(directory, "added.txt"), "new candidate file\n");
  const candidate = commit(directory, "candidate");

  const artifacts = {
    "keep.txt": { action: "retain", rationale: "approved shared retention" },
    "replace.txt": { action: "replace", rationale: "rewritten in place", targets: ["replace.txt"] },
    "remove.txt": { action: "remove", rationale: "retired legacy entry point" },
    "move-old.txt": { action: "replace", rationale: "replaced by new path", targets: ["move-new.txt"] }
  };
  return { directory, baseline, candidate, artifacts };
}

function runGate(directory, config) {
  const configPath = join(directory, "config.json");
  writeFileSync(configPath, JSON.stringify(config));
  return spawnSync(process.execPath, [script, "--config", configPath, "--candidate", "HEAD"], {
    cwd: directory,
    encoding: "utf8",
    env: gitEnvironment
  });
}

function baseConfig(fixture, overrides = {}) {
  return {
    baseline: fixture.baseline,
    scope: { kind: "whole-product" },
    permittedRetentions: ["keep.txt"],
    artifacts: fixture.artifacts,
    ...overrides
  };
}

function withFixture(callback) {
  const fixture = makeFixture();
  try {
    callback(fixture);
  } finally {
    rmSync(fixture.directory, { recursive: true, force: true });
  }
}

test("rebuild gate passes a complete whole-product inventory", () => {
  withFixture((fixture) => {
    const result = runGate(fixture.directory, baseConfig(fixture));
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /covered 4 baseline path\(s\), retired 3 legacy blob\(s\)/);
  });
});

test("rebuild gate rejects missing baseline dispositions", () => {
  withFixture((fixture) => {
    const artifacts = { ...fixture.artifacts };
    delete artifacts["remove.txt"];
    const result = runGate(fixture.directory, baseConfig(fixture, { artifacts }));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Missing baseline artifact: remove\.txt/);
  });
});

test("rebuild gate rejects unchanged same-path replacements", () => {
  withFixture((fixture) => {
    // Restore the baseline bytes in a new candidate commit so replace.txt is unchanged.
    writeFileSync(join(fixture.directory, "replace.txt"), "legacy replacement\n");
    commit(fixture.directory, "restore swapped file");
    const result = runGate(fixture.directory, baseConfig(fixture));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Replacement is unchanged: replace\.txt/);
  });
});

test("rebuild gate rejects unauthorized retention", () => {
  withFixture((fixture) => {
    const result = runGate(fixture.directory, baseConfig(fixture, { permittedRetentions: [] }));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Unapproved or missing retained artifact: keep\.txt/);
  });
});

test("rebuild gate rejects legacy blobs copied to new paths", () => {
  withFixture((fixture) => {
    writeFileSync(join(fixture.directory, "copy.txt"), "legacy removed file\n");
    commit(fixture.directory, "copy legacy blob");
    const result = runGate(fixture.directory, baseConfig(fixture));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Legacy blob survives in candidate: copy\.txt/);
  });
});

test("rebuild gate requires an exact config shape and known commit", () => {
  withFixture((fixture) => {
    const extra = runGate(fixture.directory, baseConfig(fixture, { fallbackTag: "fallback/example" }));
    assert.notEqual(extra.status, 0);
    assert.match(extra.stderr, /must contain exactly baseline, scope, permittedRetentions and artifacts/);
    const missing = runGate(fixture.directory, baseConfig(fixture, { baseline: "f".repeat(40) }));
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /Git commit not available/);
  });
});
