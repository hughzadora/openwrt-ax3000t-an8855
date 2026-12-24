# Delivery Metrics and Evidence

This record covers rebuild 1.1. The consumer imports `@rill/standard@0.1.42`
from its immutable GitHub Release archive. `package-lock.json` pins the URL and
npm integrity `sha512-miWPAX3/V8c7jYGRjHsWJs2osnaJ/1xwpsyu+4hvl+iwy14K7d2KG2M+0S5c7BLfrzqa4kLW72+4zKJHBR/UhA==`;
the verified archive SHA-256 is
`50d7761db1cc243f2a4d9f8341fdf437a4d1c4b9e286b7088ff4e970caa7a790`.

## Current delivery

| Metric | Value |
| --- | --- |
| Elapsed time | Not measured |
| Accepted features | Stable OpenWrt v25.12.7 build contract and AN8855 single-UBI patch; pinned small-package, Tailscale community, MaoFan and TurboACC sources; OpenClash optional APK; TurboACC, MaoFan, Tailscale, ttyd and UPnP defaults; LAN-only terminal/UPnP; secure Wi-Fi-first-boot policy; upstream acknowledgements; Rill Standard package pin and integrity; direct commitlint integration; draft/acceptance evidence gates |
| Retries | 0 repeated same-cause repair attempts |
| Rework | 2 candidate refinements after review and Owner correction |
| Owner interventions | 3 direct instructions/corrections: preserve commit history/no fallback/no Issue requirement; import the actual Rill toolchain; replace snapshot with stable and integrate the requested upstream packages |
| Required checks | npm lockfile install/audit, Standard gate tests, repository-check, commit policy positive/negative, PR contract positive/negative, exact-tree independent review, hosted CI |
| Maintenance burden | Medium: one pinned Node governance dependency set, one Standard evidence adapter and tests, while firmware build dependencies remain separate |

### Checks observed for this candidate

| Check | Result | Evidence |
| --- | --- | --- |
| `npm ci --ignore-scripts` | PASS | Reproduced dependencies from `package-lock.json`; 0 audit vulnerabilities |
| `npm run test:standard` | PASS | 10 tests: draft exception, strict acceptance pass/fail, missing/extra outcomes, skipped/failed evidence, stale candidate, inconsistent totals, exact-head GitHub reviewer approval, latest-review state, token-free acceptance from trusted review files, and empty/comment-only commit message rejection |
| `scripts/standard-evidence-check.mjs standard-evidence.json draft` | PASS with 2 pending external outcomes | v0.1.42 `checkDeliveryGate` accepted draft transport for all 16 outcomes; `independent-review` and `hosted-ci` remain UNVERIFIED |
| Rill acceptance logic tests | PASS | Valid complete evidence passes acceptance; missing/extra outcomes, failed/skipped evidence, stale candidate, missing/current reviewer approval and commitlint ignored-message bypasses are covered |
| `./scripts/repository-check` | PASS | Required files, shell/JavaScript/Python syntax, executable bits, SHA-pinned Actions, tracked-output exclusion, format and links (latest code rerun; rerun once docs are fully staged) |
| Rill Standard commit policy positive/negative | PASS | New candidate message accepted; invalid header and missing `Why:`/`How:` cases rejected by commitlint |
| `scripts/pull-request-check` positive/negative | PASS | Valid Summary/Validation accepted; missing Validation rejected |
| Stable patch apply check | PASS | `git -C <clean v25.12.7 checkout> apply --check patches/stable/0001-add-an8855-target.patch` against peeled commit `9b2171e9c4934faed2e074f9075c26686b55b505` |
| Stable `--prepare-only` | PASS | Fresh source tree pinned to v25.12.7; patch applied; pinned OpenWrt and requested feeds installed; pinned TurboACC setup completed; `make defconfig` retained target, package and APK mirror selections |
| Full stable build | PASS | Clean tree at `a8348eb`: kernel compiled (842 s), images, OpenClash APK `0.48.002`, `build-manifest.json` and `SHA256SUMS.txt` written; initramfs factory image 24,379,392 bytes passes the 26 MiB gate |
| Release tag contract | PASS | SemVer 2.0.0 `vMAJOR.MINOR.PATCH` contract: `--tag` values `0.1.0`, `v0.1`, `v01.0.0`, `v0.1.0/../x`, `v0.1.0 ok`, `-v0.1.0`, `v0.1.0-`, `v1.2.3.4` and `v26.12` are rejected before any `build/` path is touched; `v0.1.0`, `v0.1.0-rc.1` and `v1.2.3+build.4` proceed to staging; omitting `--tag` is rejected. No staging directory is created or removed by a dry run |
| Stable channel pin | PASS | `--upstream-sha 1111…1111` is refused with the lock and `v25.12.7` values named; only the lock SHA or the released tag SHA is accepted |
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
| External plugin delivery | Pinned small-package, Tailscale community and MaoFan feeds plus pinned TurboACC setup | Stable prepare-only updated/installed feeds, ran TurboACC setup and retained requested package selections through defconfig | PASS |
| Hook safety | Local deterministic commitlint hook | Hook source and positive commitlint invocation | PASS |
| Build/release behavior | OpenWrt stable v25.12.7 build and release entrypoints; AN8855 single-UBI patch; pinned requested feeds | `scripts/build-firmware`; `scripts/publish-release`; `patches/stable/0001-add-an8855-target.patch` | PASS |
| Recovery and limitations | Keep commit history; no fallback tag; no mandatory Issue reference | Owner decisions recorded above | PASS |
| Rill Standard toolchain | Immutable `v0.1.42` release archive, npm SRI and verified SHA-256; exported APIs used directly | Lockfile; package config; gate adapter; integrity values above | PASS |
| Core toolchain | `contract.coreToolchain` declares the canonical v0.1.42 common pins with no extra language profile; host deviations (`just` 1.40.0, `semgrep` 1.189.0, and uninstalled optional tools) are recorded here rather than claimed as installed | `standard-evidence.json`; `package-lock.json`; local host tool inventory | PASS |
| Independent review | GitHub `APPROVED` review from a user other than the PR author, bound to the exact full head SHA | GitHub reviews API; checked by `scripts/standard-acceptance.mjs` | UNVERIFIED until exact-head approval exists |
| Hosted CI | Repository gates and commit policy must pass as prerequisites to the acceptance job | `needs: [gates, commit-policy]`; trusted workflow shell fetches pull request, reviews and evidence with the review token, then the PR head's adapter evaluates them from files with no token | UNVERIFIED until the hosted jobs pass |

### Gate and recovery limits

- Hosted CI runs the package's `checkDeliveryGate` in `draft` stage: it
  validates all 16 outcomes except the external GitHub `independent-review`,
  whose `hosted-ci` row is derived from the real `gates` and `commit-policy`
  job conclusions rather than self-asserted. A running CI job therefore never
  fails waiting for a human review. Strict acceptance (`acceptance` stage)
  additionally requires an `APPROVED` review from a user other than the PR
  author bound to the exact current head SHA, and rejects any unresolved
  outcome. Acceptance runs in two separated steps: the trusted base workflow
  fetches the pull request, its reviews, the prerequisite job conclusions and
  the head's `standard-evidence.json` with the review token and writes them as
  data, then the PR head's own adapter and pinned toolchain evaluate that
  evidence in a step with no token or secret in its environment. The
  pull-request API is re-read before the fetch to confirm the head SHA has not
  moved.
- `scripts/publish-release` validates the tag against the SemVer 2.0.0
  `vMAJOR.MINOR.PATCH` contract and confines staging to `build/release-<tag>`
  before removing anything; immutability is checked before staging, a remote
  tag without a release must resolve to the manifest `repo_sha`, and dry runs
  stage into a temporary directory that is discarded.
- The preserved `main` baseline contains an older commit whose body violates
  the imported Standard's 100-character body-line rule. The PR job validates
  only commits introduced by the task branch; the baseline history remains
  unchanged per Owner decision.
- The package is a repository-governance dependency only. OpenWrt firmware
  compilation does not use Node or npm.
- Stable `--prepare-only` completed from a fresh v25.12.7 source tree. The broad
  small-package feed emitted missing-dependency and recursive-dependency
  warnings for unrelated packages during feed indexing; requested package
  selections and the stable prepare contract nevertheless passed. The pinned
  TurboACC setup script clones its default branch internally, so copied payload
  files can drift independently of its pinned script revision.
- The first full stable compile failed in `target/linux/compile`. TurboACC's
  kernel hack adds `NF_CONNTRACK_CHAIN_EVENTS` (depends on
  `NF_CONNTRACK_EVENTS`) without a default, and the selected
  `kmod-nf-conntrack-netlink` package forces `CONFIG_NF_CONNTRACK_EVENTS=y`
  through Kernel-Config, overriding the generic config's `is not set`. The
  child symbol then appears as a new prompt and the kernel's non-interactive
  `syncconfig` aborts on it. `scripts/build-firmware` now declares the symbol
  off in `target/linux/generic/config-6.12` after the TurboACC setup, which
  keeps plain flow-offloading on the upstream conntrack path.
- A full stable compile then completed from a fresh source tree at repo commit
  `a8348eb`: `target/linux/compile` took 842 s, the initramfs factory image is
  24,379,392 bytes (24.4 MB, under the 26 MiB gate), and `build-manifest.json`
  records upstream `9b2171e9` plus all four pinned feed/setup revisions.
  Physical flash and recovery acceptance remain outstanding, and built images
  prove compilation, not device behaviour.
