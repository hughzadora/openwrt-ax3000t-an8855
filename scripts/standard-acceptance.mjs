import { readFile } from "node:fs/promises";
import { checkDeliveryGate } from "@rill/standard";
import { assertCompleteOutcomes, hasExactHeadReviewRecord, requiredOutcomes } from "./standard-evidence.mjs";

const [file, repository, pullNumber, headSha, stage = "acceptance"] = process.argv.slice(2);
const token = process.env.GITHUB_TOKEN;
if (!file || !repository || !/^\d+$/.test(pullNumber ?? "") || !/^[0-9a-f]{40}$/i.test(headSha ?? "") || !["draft", "acceptance"].includes(stage) || !token) {
  console.error("Usage: GITHUB_TOKEN=... node scripts/standard-acceptance.mjs EVIDENCE.json OWNER/REPO PR_NUMBER HEAD_SHA");
  process.exit(2);
}

try {
  const pullResponse = await fetch(`https://api.github.com/repos/${repository}/pulls/${pullNumber}`, {
    headers: { accept: "application/vnd.github+json", authorization: `Bearer ${token}`, "x-github-api-version": "2022-11-28" }
  });
  if (!pullResponse.ok) throw new Error(`GitHub pull request API returned HTTP ${pullResponse.status}`);
  const pull = await pullResponse.json();
  if (pull.head?.sha?.toLowerCase() !== headSha.toLowerCase()) throw new Error("Pull request head changed during acceptance");

  const report = JSON.parse(await readFile(file, "utf8"));
  assertCompleteOutcomes(report);
  report.candidate = headSha;
  report.outcomes["hosted-ci"] = { status: "PASS", implementation: "Required CI jobs completed successfully", verification: `Repository gates and commit policy passed as prerequisites for this acceptance job on ${headSha}`, evidence: [headSha] };
  const reviewed = hasExactHeadReviewRecord(pull.body, headSha);
  report.outcomes["independent-review"] = {
    status: reviewed ? "PASS" : "UNVERIFIED",
    implementation: "Independent review report recorded in the pull request body",
    verification: reviewed ? `Review report is bound to ${headSha}` : `No review report for ${headSha}`,
    evidence: [headSha, `pull-request:${pullNumber}`]
  };
  const rows = Object.values(report.outcomes);
  const skipped = rows.filter((row) => row.status !== "PASS").length;
  report.contract.metrics.qualityChecks = { required: rows.length, passed: rows.length - skipped, failed: 0, skipped };
  if (stage === "acceptance" && !reviewed) throw new Error("Strict acceptance requires an independent review record for the exact head");
  const gateStage = stage === "draft" ? "draft" : "acceptance";
  const result = checkDeliveryGate(report, requiredOutcomes, gateStage);
  console.log(`Rill Standard ${gateStage} passed for ${headSha}: ${result.accepted}`);
} catch (error) {
  console.error(`Rill Standard acceptance failed: ${error.message}`);
  process.exitCode = 1;
}
