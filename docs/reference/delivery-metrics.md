# Delivery Metrics and Rebuild Evidence

This record tracks substantive deliveries and maps Rill Standard outcomes to
consumer-native mechanisms and exact evidence sources.

## 2026-12-23 — full repository rebuild and clean-history replacement

Owner decision (native structured choice): replace `main` with a fresh clean
history; do not retain old objects (no fallback tag, no `v26.09` tag/Release,
no new Issue).

| Metric | Value |
| --- | --- |
| Elapsed time | ~40 min to reviewed candidate (start 2026-12-23 10:15 CST); landing recorded in the delivery report |
| Accepted features | Rill Standard presentation contract (`README.md` + `docs/README.md`), format and link checks, Conventional Commits + `Why:`/`How:` policy with native Git hook and hosted CI, English-authoritative docs, delivery metrics record, preserved build/release/patch behavior; removed Dependabot version-update config to avoid policy-incompatible automated commits |
| Retries | 0 same-cause repair attempts |
| Rework | 3 (policy exemptions and format/link hardening; first review fixes; second review fixes) |
| Owner interventions | 1 structured decision (rebuild scope + retention) |
| Required checks | repository-check, format, links, commit policy, channel prepare-only (both channels), independent review, hosted CI |
| Maintenance burden | 4 new scripts, 1 native hook, 2 new docs (446 new lines) |

### Required versus passed checks

| Check | Required | Result | Evidence |
| --- | --- | --- | --- |
| `./scripts/repository-check` | yes | PASS | Required files, shell/Python syntax, executable bits, SHA-pinned Actions (including list-form `uses:`), tracked output, format and links |
| `./scripts/check-format` | yes | PASS | 30 tracked text files checked; negative CRLF, missing-final-newline, trailing-whitespace and missing-file tests fail as expected |
| `./scripts/check-links` | yes | PASS | 49 relative links resolve across 9 Markdown files; negative missing-target and repository-escape tests fail as expected |
| `./scripts/commit-msg-check` positive/negative | yes | PASS | Valid message passes; missing `Why:`, bad header, spoofed `Merge ` header and missing file fail |
| `./scripts/commit-policy-check` | yes | PASS | Old non-compliant commit fails; candidate root commit passes; real merge commit is detected by parent count |
| `./scripts/build-firmware --channel main --prepare-only` | yes | PASS | Static lock `9f3157aa2ad5481de947bbfbba3e2eb065486a26`; patches applied and defconfig validated |
| `./scripts/build-firmware --channel openwrt-24.10 --prepare-only` | yes | PASS | Resolved `7591ac628475a6e0cd37601a8b6d12d335ff6818`; patches applied and defconfig validated |
| Independent review of exact candidate tree | yes | PASS | Independent subagent review; findings fixed and re-review confirmed before commit |
| Hosted CI on pushed `main` commit | yes | Post-push verification | GitHub Actions `CI` workflow (`gates` + `commit-policy`) on the pushed main commit; result recorded in the delivery report |

### Standard evidence matrix

| Standard outcome | Required result | Consumer-native mechanism | Evidence source | Status |
| --- | --- | --- | --- | --- |
| Owner communication and decisions | Material scope/risk decision through native structured choice | Claude Code `AskUserQuestion`; compact Chinese report | This record and conversation decision | PASS |
| Environment discovery | Inspect host tools, scripts, CI and hooks before choosing mechanisms | Tool inventory; `scripts/README.md`; workflows | This record | PASS |
| Presentation contract | Canonical README + portal; authoritative docs; language contract; navigation; format/link checks | `README.md`; `docs/README.md`; `scripts/check-format`; `scripts/check-links` | `repository-check` output | PASS |
| Documentation contract | Authoritative owners identified; README/portal synchronized; no stale issue or workflow references | `README.md`; `docs/README.md`; area READMEs | Link check; stale-reference search | PASS |
| Format and link checks | Deterministic local and hosted checks | `scripts/check-format`; `scripts/check-links`; `scripts/repository-check`; `.github/workflows/ci.yml` | Local run; workflow configuration | PASS |
| Distributed commit policy | Conventional Commits with non-empty `Why:` and `How:` | `.githooks/commit-msg`; `scripts/commit-msg-check`; `scripts/commit-policy-check`; CI commit-policy job | Hook tests; candidate commit check; workflow configuration | PASS |
| Delivery metrics record | Time, features, retries, rework, interventions, checks, burden | This file | File content | PASS |
| Hook safety | Narrow deterministic hook; allow/block/missing-dependency tested | `.githooks/commit-msg`; local tests | Hook test output | PASS |
| Build/release behavior preserved | Both channels prepare cleanly; release path unchanged | `scripts/build-firmware --prepare-only`; `scripts/repository-check` | Prepare-only output | PASS |
| Recovery and limitations | Destructive replacement explicitly authorized; no fallback retained per Owner decision | Owner structured decision; this record | This record | PASS |
| Independent review | Review exact candidate tree before commit/landing | Independent subagent review | Re-review confirmation recorded in the delivery report | PASS |
| Hosted CI gate configuration | Gates and commit-policy workflow defined and locally exercised | `.github/workflows/ci.yml`; local equivalents | Workflow file; local runs; post-push run in delivery report | PASS |

### Limitations

- The Owner explicitly declined a fallback tag and an owning Issue, so the
  previous commit and `v26.09` Release are intentionally not recoverable after
  deletion.
- Force-pushing and deleting refs removes repository-visible references, but a
  hosting provider may retain unreachable backend objects until its own
  garbage collection; this rebuild cannot force that provider-side purge.
- Hosted CI runs after the push; its run result is recorded in the delivery
  report rather than inside this pre-push commit.
- Firmware compilation and physical flash acceptance are out of scope for this
  repository-only rebuild; channel preparation and repository gates are the
  verification boundary.
- Repository-level Dependabot security updates may still open PRs; automated
  commits must be amended or squash-merged with a policy-compliant message.
