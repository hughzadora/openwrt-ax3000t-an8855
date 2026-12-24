#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { checkRebuildGate } from "@rill/standard";

const OID = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const CONFIG_KEYS = "artifacts,baseline,permittedRetentions,scope";

function git(root, args, options = {}) {
  return execFileSync("git", ["-C", root, ...args], {
    encoding: options.encoding ?? "utf8",
    maxBuffer: options.maxBuffer ?? 64 * 1024 * 1024
  });
}

export function parseTree(buffer) {
  const text = Buffer.isBuffer(buffer) ? buffer.toString("utf8") : String(buffer);
  const files = {};
  for (const entry of text.split("\0")) {
    if (!entry) continue;
    const tab = entry.indexOf("\t");
    if (tab < 0) throw new Error("Malformed git ls-tree entry");
    const fields = entry.slice(0, tab).split(" ");
    const path = entry.slice(tab + 1);
    if (fields.length !== 3 || !OID.test(fields[2]) || !path) {
      throw new Error("Malformed git ls-tree entry");
    }
    files[path] = fields[2];
  }
  return files;
}

export function gitTree(root, commit) {
  const buffer = git(root, ["ls-tree", "-r", "-z", "--full-tree", commit], {
    encoding: "buffer",
    maxBuffer: 64 * 1024 * 1024
  });
  return { commit, files: parseTree(buffer) };
}

export function validateConfig(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("rebuild evidence config must be a JSON object");
  }
  if (Object.keys(config).sort().join(",") !== CONFIG_KEYS) {
    throw new Error("rebuild evidence config must contain exactly baseline, scope, permittedRetentions and artifacts");
  }
  if (typeof config.baseline !== "string" || !OID.test(config.baseline)) {
    throw new Error("rebuild evidence baseline must be a full Git commit id");
  }
  const scope = config.scope;
  if (!scope || typeof scope !== "object" || Array.isArray(scope)) {
    throw new Error("rebuild evidence scope must be an object");
  }
  if (scope.kind === "whole-product") {
    if (Object.keys(scope).length !== 1) {
      throw new Error("whole-product scope takes no extra keys");
    }
  } else if (scope.kind === "subsystem") {
    if (
      Object.keys(scope).sort().join(",") !== "kind,paths" ||
      !Array.isArray(scope.paths) ||
      scope.paths.length === 0 ||
      scope.paths.some((entry) => typeof entry !== "string" || !entry)
    ) {
      throw new Error("subsystem scope requires a non-empty paths array");
    }
  } else {
    throw new Error("rebuild evidence scope must be whole-product or subsystem");
  }
  if (
    !Array.isArray(config.permittedRetentions) ||
    config.permittedRetentions.some((entry) => typeof entry !== "string" || !entry)
  ) {
    throw new Error("rebuild evidence permittedRetentions must be a string array");
  }
  if (!config.artifacts || typeof config.artifacts !== "object" || Array.isArray(config.artifacts)) {
    throw new Error("rebuild evidence artifacts must be an object");
  }
  return config;
}

function resolveCommit(root, ref) {
  let value;
  try {
    value = git(root, ["rev-parse", "--verify", `${ref}^{commit}`]).trim();
  } catch {
    throw new Error(`Git commit not available: ${ref}`);
  }
  if (!OID.test(value)) throw new Error(`Invalid commit identity: ${value}`);
  return value;
}

export function runRebuildGate({ root, configPath = "rebuild-evidence.json", candidate = "HEAD" }) {
  const repoRoot = git(root, ["rev-parse", "--show-toplevel"]).trim();
  const absoluteConfig = resolve(repoRoot, configPath);
  const config = validateConfig(JSON.parse(readFileSync(absoluteConfig, "utf8")));
  const baseline = resolveCommit(repoRoot, config.baseline);
  if (baseline !== config.baseline) {
    throw new Error(`Configured baseline ${config.baseline} resolved to ${baseline}`);
  }
  const candidateCommit = resolveCommit(repoRoot, candidate);
  const baselineTree = gitTree(repoRoot, baseline);
  const candidateTree = gitTree(repoRoot, candidateCommit);
  const report = {
    baseline,
    candidate: candidateCommit,
    artifacts: config.artifacts
  };
  const result = checkRebuildGate(
    report,
    baselineTree,
    candidateTree,
    config.scope,
    config.permittedRetentions
  );
  return { ...result, baseline, candidate: candidateCommit };
}

function main(argv) {
  let root = process.cwd();
  let configPath = "rebuild-evidence.json";
  let candidate = "HEAD";
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--config") {
      configPath = argv[++index];
      if (!configPath) throw new Error("--config needs a path");
    } else if (argument === "--candidate") {
      candidate = argv[++index];
      if (!candidate) throw new Error("--candidate needs a revision");
    } else if (argument === "-h" || argument === "--help") {
      console.log("Usage: scripts/rebuild-gate.mjs [--config FILE] [--candidate REV]");
      return;
    } else {
      throw new Error(`unknown argument: ${argument}`);
    }
  }
  const result = runRebuildGate({ root, configPath, candidate });
  console.log(
    `ok: rebuild structure verified: baseline ${result.baseline}, candidate ${result.candidate}, ` +
      `covered ${result.covered} baseline path(s), retired ${result.retiredBlobs} legacy blob(s)`
  );
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : "";
if (import.meta.url === invokedPath) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`error: ${error.message}`);
    process.exitCode = 1;
  }
}
