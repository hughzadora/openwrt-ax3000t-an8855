# Delivery Metrics and Evidence

This record covers rebuild 1.1. The consumer imports `@rill/standard@0.1.40`
from its immutable GitHub Release archive. `package-lock.json` pins the URL and
npm integrity `sha512-8ctBoNWdjDulLS+sRTnSG/dJgcmFETpIfgZhD1G/69A794am8sd1pLCaz5No6T5xwtWXlG1e62Coqu1PeVVznw==`;
the verified archive SHA-256 is
`5a9f86878daacbb2998b831ccb0d2407c5a181d0e57c6c0be671478392f4bbac`.

## Current delivery

| Metric | Value |
| --- | --- |
| Elapsed time | Not measured |
| Accepted features | README and root index contract; synchronized documentation portal; Rill Standard package pin and integrity; direct Standard commitlint configuration; hook and hosted commit policy migration; full outcome evidence file and draft/acceptance gate adapter; evidence-gate tests; removed mandatory PR Issue reference |
| Retries | 0 repeated same-cause repair attempts |
| Rework | 2 candidate refinements after review and Owner correction |
| Owner interventions | 2 structured decisions/corrections: preserve commit history/no fallback/no Issue requirement; import the actual Rill toolchain and remove old policy implementation |
| Required checks | npm lockfile install/audit, Standard gate tests, repository-check, commit policy positive/negative, PR contract positive/negative, exact-tree independent review, hosted CI |
| Maintenance burden | Medium: one pinned Node governance dependency set, one Standard evidence adapter and tests, while firmware build dependencies remain separate |

### Checks observed for this candidate

| Check | Result | Evidence |
| --- | --- | --- |
| `npm ci --ignore-scripts` | PASS | Reproduced dependencies from `package-lock.json`; 0 audit vulnerabilities |
| `npm run test:standard` | PASS | 9 tests: draft exception, strict acceptance pass/fail, missing/extra outcomes, skipped/failed evidence, stale candidate, inconsistent totals, exact-head reviewer state, and ignored-message commitlint bypasses |
| `scripts/standard-evidence-check.mjs standard-evidence.json draft` | PASS with 2 pending external outcomes | Rill `checkDeliveryGate` accepted draft transport; only `independent-review` and `hosted-ci` remain UNVERIFIED |
| Rill acceptance logic tests | PASS | Valid complete evidence passes acceptance; missing/extra outcomes, failed/skipped evidence, stale candidate, missing/current reviewer approval and commitlint ignored-message bypasses are covered |
| `./scripts/repository-check` | PASS | Required files, shell/JavaScript/Python syntax, executable bits, SHA-pinned Actions, tracked-output exclusion, format and links |
| Rill Standard commit policy positive/negative | PASS | New candidate message accepted; invalid header and missing `Why:`/`How:` cases rejected by commitlint |
| `scripts/pull-request-check` positive/negative | PASS | Valid Summary/Validation accepted; missing Validation rejected |
| Mainline `--prepare-only` | UNVERIFIED in this candidate | This change does not alter firmware build behavior; not rerun |
| Independent review | UNVERIFIED | Must review the final candidate tree after all edits |
| Hosted CI | UNVERIFIED | Must run on the pushed draft PR head |

### Rill Standard outcome matrix

| Outcome | Consumer-native implementation | Evidence | Status |
| --- | --- | --- | --- |
| Owner communication and decisions | Native structured decisions and concise Chinese reports | Current delivery record | PASS |
| Environment discovery | Repository scripts, workflow, hook and installed release inspected | `AGENTS.md`; `scripts/README.md` | PASS |
| Presentation contract | README, documentation portal, source index, format and link checks | `README.md`; `INDEX.md`; `docs/README.md`; `repository-check` | PASS |
| Documentation contract | Authoritative owners and synchronized navigation | `AGENTS.md`; README; docs portal; index | PASS |
| Format and link checks | Native deterministic checks in repository validation and hosted CI | `scripts/check-format`; `scripts/check-links`; repository-check output | PASS |
| Distributed commit policy | Pinned Rill config consumed by commitlint in hook and CI | `commitlint.config.mjs`; `.githooks/commit-msg`; `scripts/commit-policy-check` | PASS |
| PR body contract | Summary and Validation headings; no mandatory Issue reference | `scripts/pull-request-check`; `.github/workflows/pull-request.yml` | PASS |
| Delivery metrics | Required metrics and complete outcome map | This file; `standard-evidence.json` | PASS |
| Hook safety | Local deterministic commitlint hook | Hook source and positive commitlint invocation | PASS |
| Build/release behavior | Existing OpenWrt mainline and release entrypoints retained | `scripts/build-firmware`; `scripts/publish-release` | PASS |
| Recovery and limitations | Keep commit history; no fallback tag; no mandatory Issue reference | Owner decisions recorded above | PASS |
| Rill Standard toolchain | Immutable `v0.1.40` release archive, npm SRI and verified SHA-256; exported APIs used directly | Lockfile; package config; gate adapter; integrity values above | PASS |
| Independent review | Independent review report recorded in the PR body with the exact full head SHA | Review result from a separate reviewer; checked by `scripts/standard-acceptance.mjs` | UNVERIFIED until exact-head review is recorded |
| Hosted CI | Repository gates and commit policy must pass as prerequisites to the acceptance job | `needs: [gates, commit-policy]`; acceptance job evaluates the same PR head | UNVERIFIED until the hosted jobs pass |

### Gate and recovery limits

- Hosted CI runs the package's `checkDeliveryGate` in `draft` stage. The Standard
  permits only `external-plugin-delivery`, `independent-review`, and `hosted-ci`
  to remain `UNVERIFIED` at this stage; acceptance rejects every unresolved
  outcome. A draft PR runs only the draft gate. Marking it ready or editing its
  body triggers strict acceptance. The independent reviewer result is recorded
  in the PR body as `<!-- independent-review: PASS <full-head-sha> -->`; a
  different candidate SHA fails closed. Acceptance checks that the PR head has
  not changed and requires repository gates and commit policy to pass first.
- The preserved `main` baseline contains an older commit whose body violates
  the imported Standard's 100-character body-line rule. The PR job validates
  only commits introduced by the task branch; the baseline history remains
  unchanged per Owner decision.
- The package is a repository-governance dependency only. OpenWrt firmware
  compilation does not use Node or npm.
- TurboACC setup and MaoFan feed track upstream `main`; preparation requires
  network access. Firmware compilation and physical flash acceptance are outside
  the repository gate boundary.
