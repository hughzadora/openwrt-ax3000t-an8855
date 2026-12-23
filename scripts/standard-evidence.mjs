export const requiredOutcomes = [
  "owner-communication",
  "environment-discovery",
  "presentation-contract",
  "documentation-contract",
  "format-and-link-checks",
  "distributed-commit-policy",
  "pr-body-contract",
  "delivery-metrics",
  "hook-safety",
  "build-release-preservation",
  "recovery-and-limitations",
  "rill-standard-toolchain",
  "external-plugin-delivery",
  "independent-review",
  "hosted-ci"
];

export function assertCompleteOutcomes(report) {
  const actual = Object.keys(report.outcomes ?? {}).sort();
  const required = [...requiredOutcomes].sort();
  if (JSON.stringify(actual) !== JSON.stringify(required)) {
    throw new Error("Evidence outcomes do not match the complete required outcome list");
  }
}

export function assertCandidate(report, expectedCandidate) {
  if (expectedCandidate && report.candidate !== expectedCandidate) {
    throw new Error(`Stale candidate evidence: expected ${expectedCandidate}, got ${report.candidate}`);
  }
}

export function hasExactHeadReviewRecord(body, headSha) {
  return (body ?? "").includes(`<!-- independent-review: PASS ${headSha} -->`);
}
