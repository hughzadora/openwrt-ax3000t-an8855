#!/usr/bin/env bun
import { readFile } from "node:fs/promises";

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
  "core-toolchain",
  "rebuild-structure",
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

export function hasExactHeadReviewRecord(reviews, authorLogin, headSha) {
  if (!Array.isArray(reviews)) return false;
  const latestByReviewer = new Map();
  for (const review of reviews) {
    const login = review.user?.login;
    if (!login || login === authorLogin || review.commit_id?.toLowerCase() !== headSha.toLowerCase()) continue;
    const previous = latestByReviewer.get(login);
    if (!previous || Date.parse(review.submitted_at ?? "") >= Date.parse(previous.submitted_at ?? "")) {
      latestByReviewer.set(login, review);
    }
  }
  return [...latestByReviewer.values()].some((review) => review.state === "APPROVED");
}
