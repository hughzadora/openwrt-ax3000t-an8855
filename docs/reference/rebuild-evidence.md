# Rebuild Evidence Matrix

Navigation: [Documentation portal](../README.md) ·
[README.md](../../README.md) · [Repository index](../../INDEX.md)

This record owns the v0.1.42 whole-product rebuild evidence for PR #2. The
authoritative baseline dispositions are in
[`rebuild-evidence.json`](../../rebuild-evidence.json); the Standard outcome
map is in [`standard-evidence.json`](../../standard-evidence.json). Delivery
metrics and release evidence are in
[delivery-metrics.md](delivery-metrics.md).

## Standard pin and baseline

| Item | Value |
| --- | --- |
| Standard package | `@rill/standard@0.1.42` (immutable GitHub Release archive) |
| Archive SHA-256 | `50d7761db1cc243f2a4d9f8341fdf437a4d1c4b9e286b7088ff4e970caa7a790` |
| Lockfile integrity | `sha512-miWPAX3/V8c7jYGRjHsWJs2osnaJ/1xwpsyu+4hvl+iwy14K7d2KG2M+0S5c7BLfrzqa4kLW72+4zKJHBR/UhA==` |
| Baseline commit | `d9c70f5faf5744908b80d2501abfc7133c293661` (`origin/main`, the commit being replaced) |
| Fallback tag | Planned: `fallback/rebuild-2026-12-24` on the baseline; not yet pushed or verified from a fresh clone |
| Recovery command | `git switch -c recovery/rebuild fallback/rebuild-2026-12-24` |
| Scope | Whole-product: every one of the 28 tracked paths in the baseline commit |
| Candidate | Exact PR head SHA; generated at runtime, never embedded in a committed file |

The fallback tag preserves the pre-rebuild product state. It is never moved;
recovery branches from it without resetting `main`.

## Target structural map

| Area | Owner | User/developer entry point and boundary |
| --- | --- | --- |
| Product entry | `README.md`, `README.zh-CN.md`, `docs/README.md`, `INDEX.md` | English README is authoritative; Simplified Chinese mirror preserves semantics, links and runnable commands; portal owns roster/language/presentation contracts; index maps paths |
| Agent contract | `AGENTS.md` | Product boundary, architecture, privacy rules and validation commands |
| Firmware build | `scripts/build-firmware`, `scripts/generate-config-seed.sh`, `scripts/inject-firstboot-defaults.sh` | Single build entry point for OpenWrt stable `v25.12.7`; canonical config seed and first-boot defaults; `--prepare-only` validates without compiling |
| Downstream delta | `patches/VERIFIED_COMMIT`, `patches/stable/`, `patches/common/`, `patches/README.md` | Exact stable lock, AN8855 single-UBI target delta, shared DTS and patch ownership ledger |
| Release | `scripts/publish-release`, `.github/workflows/ci.yml` | Local immutable SemVer GitHub Release from build outputs; hosted CI runs cheap governance gates only |
| Governance | `package.json`, `package-lock.json`, `standard-evidence.json`, `rebuild-evidence.json` | Pinned `@rill/standard@0.1.42`, 17-outcome evidence and authoritative rebuild dispositions |
| Verification | `scripts/repository-check`, `scripts/check-format`, `scripts/check-links`, `scripts/standard-evidence-check.mjs`, `scripts/standard-acceptance.mjs`, `scripts/commit-policy-check`, `scripts/pull-request-check`, `scripts/rebuild-gate.mjs` | Deterministic local gates and exact-head hosted acceptance; no parallel framework |
| Hooks | `.githooks/commit-msg`, `commitlint.config.mjs` | Native commit-msg hook delegating to Rill Standard commitlint |
| Documentation set | `docs/development/guide.md`, `docs/operations/home-router.md`, `docs/reference/router-state.md`, `docs/reference/delivery-metrics.md`, `scripts/README.md`, `patches/README.md` | One authoritative owner per fact; generic public guidance only |

## Baseline inventory and dispositions

`rebuild-evidence.json` is the authoritative disposition for all 28 tracked
paths in the baseline tree; the gate verifies coverage, retirement, retention
permission and replacement blobs from native Git snapshots.

| Disposition | Count | Paths |
| --- | --- | --- |
| Replace in place | 22 | `AGENTS.md`, `README.md`, `.gitignore`, `.githooks/commit-msg`, `.github/workflows/ci.yml`, `docs/README.md`, `docs/development/guide.md`, `docs/operations/home-router.md`, `docs/reference/delivery-metrics.md`, `docs/reference/router-state.md`, `patches/README.md`, `patches/VERIFIED_COMMIT`, `scripts/build-firmware`, `scripts/check-format`, `scripts/check-links`, `scripts/commit-policy-check`, `scripts/generate-config-seed.sh`, `scripts/inject-firstboot-defaults.sh`, `scripts/publish-release`, `scripts/pull-request-check`, `scripts/README.md`, `scripts/repository-check` |
| Replace from retired path | 1 | `patches/main/0001-add-an8855-target.patch` → `patches/stable/0001-add-an8855-target.patch` |
| Retain (permitted) | 4 | `.gitattributes` (LF normalization), `.github/workflows/pull-request.yml` (hosted PR body/validation contract), `patches/common/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts` (authoritative single-UBI DTS), `scripts/check-image-size.sh` (26 MiB initramfs gate) |
| Planned removal | 1 | `scripts/commit-msg-check` (unused duplicate policy; removal is pending) |

The candidate adds the governance files required by v0.1.42 and this rebuild
(`README.zh-CN.md`, `rebuild-evidence.json`, `scripts/rebuild-gate.mjs`,
`scripts/rebuild-gate.test.mjs`, `docs/reference/rebuild-evidence.md`,
`package.json`, `package-lock.json`, `commitlint.config.mjs`,
`standard-evidence.json`, `INDEX.md`, the Standard evidence scripts and tests).
New paths are additions, not baseline dispositions.

## Rebuild evidence matrix

Each applicable Standard outcome has one row with the required result, the
consumer-native enforcement mechanism, the exact evidence source and status.
The matrix also names the distributed commit policy, documentation contract,
format and link checks, and delivery metrics record explicitly.

| Outcome or contract | Required result | Consumer-native enforcement | Exact evidence source | Status |
| --- | --- | --- | --- | --- |
| `owner-communication` | Compact, structured Owner decisions and evidence | Native structured decisions; Chinese evidence reports | `docs/reference/delivery-metrics.md`; PR #2 | PASS |
| `environment-discovery` | Host and repository capabilities discovered before migration | Repository scripts, hooks, workflows and installed release inspected | `scripts/README.md`; `.github/workflows/ci.yml`; `AGENTS.md` | PASS |
| `presentation-contract` | README, mirror, portal, index and navigation synchronized | `scripts/repository-check`; `scripts/check-links`; `scripts/check-format` | `README.md`; `README.zh-CN.md`; `INDEX.md`; `docs/README.md` | PASS |
| `documentation-contract` | One authoritative owner per fact; portal roster matches tracked docs | `scripts/repository-check`; documentation contract in evidence | `docs/README.md`; `standard-evidence.json`; this record | PASS |
| `format-and-link-checks` | Tracked formatting and relative Markdown links pass | `scripts/check-format`; `scripts/check-links` run by `repository-check` and hosted CI | `scripts/check-format`; `scripts/check-links`; CI `Project validation` | PASS |
| `distributed-commit-policy` | Conventional Commits with non-empty `Why:`/`How:` enforced locally and in CI | `.githooks/commit-msg`; `scripts/commit-policy-check`; hosted `Commit policy` job | `commitlint.config.mjs`; `.githooks/commit-msg`; `scripts/standard-evidence-check.test.mjs` | PASS |
| `pr-body-contract` | PR body has `## Summary` and `## Validation` | `scripts/pull-request-check` in `.github/workflows/pull-request.yml` | `scripts/pull-request-check`; hosted `Pull Request contract` | PASS |
| `delivery-metrics` | Honest elapsed, features, retries, rework, interventions, checks, burden | Checked against Standard schema by `checkDeliveryGate` | `docs/reference/delivery-metrics.md`; `standard-evidence.json` | PASS |
| `hook-safety` | Narrow deterministic commit hook; empty/comment messages rejected | Native `commit-msg` hook delegating to pinned commitlint | `.githooks/commit-msg`; commitlint hook tests | PASS |
| `build-release-preservation` | Stable v25.12.7 build contract, AN8855 target and immutable release path preserved | `scripts/build-firmware`; `scripts/publish-release`; CI entrypoint checks | `scripts/build-firmware`; `scripts/publish-release`; `patches/stable/0001-add-an8855-target.patch`; `patches/VERIFIED_COMMIT`; delivery metrics | PASS (physical flash remains outstanding) |
| `recovery-and-limitations` | Fallback/recovery path and limitations recorded | Annotated fallback tag at baseline; recovery command documented | Planned tag `fallback/rebuild-2026-12-24`; this record; delivery metrics | UNVERIFIED until push and fresh-clone verification |
| `rill-standard-toolchain` | Pinned immutable Standard archive and lockfile integrity | `package.json` release URL; `package-lock.json` SRI | `package.json`; `package-lock.json`; delivery metrics | PASS |
| `external-plugin-delivery` | Pinned feeds/TurboACC applied and retained by defconfig | `scripts/build-firmware`; stable `--prepare-only`; clean full build | Build manifest at `a8348eb`; delivery metrics | PASS |
| `core-toolchain` | Canonical v0.1.42 common pins validated; applicability honest | `checkCoreToolchain` via `checkDeliveryGate`; host deviations recorded | `standard-evidence.json`; `package-lock.json`; delivery metrics | PASS with recorded host limitation |
| `rebuild-structure` | Whole-product baseline coverage, dispositions and legacy retirement proven | `scripts/rebuild-gate.mjs` calls `checkRebuildGate` with native Git snapshots; local and hosted execution is pending | `rebuild-evidence.json`; `scripts/rebuild-gate.mjs`; `scripts/rebuild-gate.test.mjs`; future CI logs | UNVERIFIED until tests and committed-candidate gate pass |
| `independent-review` | Non-author GitHub `APPROVED` review on the exact head SHA | `scripts/standard-acceptance.mjs` reads GitHub reviews; strict acceptance gate | PR #2 reviews API; acceptance logs | UNVERIFIED until Owner approves exact head |
| `hosted-ci` | Required hosted jobs succeed on the exact head SHA | GitHub Actions `gates` and `commit-policy` prerequisites; `standard-acceptance.mjs` draft job | `.github/workflows/ci.yml`; exact-head run logs | UNVERIFIED in committed record; CI derives PASS on exact head |
| Distributed commit policy contract | Policy distributed by `@rill/standard` and executed natively | `commitlintConfig` import; hook; CI range check | `commitlint.config.mjs`; `scripts/commit-policy-check` | PASS |
| Documentation contract | Canonical README, separate About/Acknowledgements, mirror, authoritative roster and ToC | `scripts/repository-check`; `scripts/check-links`; Standard documentation schema | `docs/README.md`; `README.md`; `README.zh-CN.md`; `standard-evidence.json` | PASS |
| Format checks | No CRLF, missing final newline or trailing whitespace in tracked text | `scripts/check-format` | `scripts/check-format`; `scripts/repository-check` | PASS |
| Link checks | All relative Markdown links and anchors resolve inside the repository | `scripts/check-links` | `scripts/check-links`; `scripts/repository-check` | PASS |
| Delivery metrics record | Current metrics, checks, outcome matrix and limitations recorded | `checkDeliveryGate` schema; periodic review | `docs/reference/delivery-metrics.md` | PASS |

Draft transport may carry only evidenced UNVERIFIED `independent-review` and
`hosted-ci` rows. The current candidate is not eligible for draft transport:
`recovery-and-limitations` and `rebuild-structure` remain UNVERIFIED until the
fallback tag is verified and the rebuild tests/gate pass. Strict acceptance
also requires a real exact-head approval and successful hosted jobs; the
release publish path is separate from Rill PR acceptance.

## Retired paths, caller migration and obsolete references

- `scripts/commit-msg-check` is identified for removal; it remains in the
  current working tree, so the declared disposition is not yet satisfied. The
  native hook and CI already delegate directly to pinned commitlint.
- `patches/main/0001-add-an8855-target.patch` is retired and replaced by
  `patches/stable/0001-add-an8855-target.patch`; `scripts/build-firmware`,
  `.github/workflows/ci.yml`, `patches/README.md`, `README.md`, the Chinese
  mirror, the development guide and `INDEX.md` point only at the stable path.
- The `vYY.MM[.N]` release tag contract is retired and replaced by explicit
  SemVer 2.0.0 `vMAJOR.MINOR.PATCH` tags; `README.md`, `README.zh-CN.md`,
  `scripts/README.md` and delivery metrics describe only the SemVer contract.
- Stale documentation references to `@rill/standard@0.1.40` and the old
  16-outcome count are corrected to `0.1.42` and 17 outcomes.
- The duplicate `## Acknowledgements` heading in the pre-rebuild README is
  corrected to `## Capabilities` before the real Acknowledgements section.

## Verification and limitations

- Local structural gate and negative tests are implemented but not yet run.
  The intended gate compares `git ls-tree -r --full-tree` snapshots of the
  configured baseline and committed `HEAD`; `checkRebuildGate` validates every
  disposition, retention, replacement blob and retired blob. Execution remains
  required before these rows can be marked PASS.
- Hosted verification: the `Commit policy` job runs `npm run test:standard`,
  `node scripts/rebuild-gate.mjs` and the draft Standard gate on the exact
  pull-request head.
- Core-toolchain limitation: the host installs Bun 1.5.0 and Python 3.15.3 but
  has `just` 1.40.0, `semgrep` 1.189.0 and lacks several optional/profile
  tools (`oxfmt`, `shellcheck`, `actionlint`, `lefthook`, `gitleaks`,
  `rumdl`, `typos`). The evidence declares the canonical v0.1.42 common pins
  and no extra language profile; native execution is claimed only for the
  checks that actually run in this repository (Node/npm, Python, shell, Git,
  GitHub Actions). This deviation is recorded, not hidden.
- Physical flash and recovery acceptance of the built firmware remains
  outstanding and is never implied by a green gate or GitHub Release.
