#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { checkDeliveryGate } from "@rill/standard";
import { assertCandidate, assertCompleteOutcomes, requiredOutcomes } from "./standard-evidence.mjs";

const [, , file, stage = "acceptance", expectedCandidate] = process.argv;
if (!file || !["draft", "acceptance"].includes(stage)) {
  console.error("Usage: scripts/standard-evidence-check.mjs EVIDENCE.json [draft|acceptance] [expected-candidate]");
  process.exit(2);
}

try {
  const report = JSON.parse(await readFile(file, "utf8"));
  assertCompleteOutcomes(report);
  assertCandidate(report, expectedCandidate);
  const result = checkDeliveryGate(report, requiredOutcomes, stage);
  console.log(`Rill Standard ${stage} gate: ${result.accepted ? "accepted" : `pending ${result.pending.join(", ")}`}`);
  if (stage === "acceptance" && !result.accepted) process.exitCode = 1;
} catch (error) {
  console.error(`Rill Standard evidence rejected: ${error.message}`);
  process.exitCode = 1;
}
