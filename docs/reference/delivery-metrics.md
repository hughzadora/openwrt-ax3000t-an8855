# Delivery Metrics and Evidence

This record covers the v0.1.42 whole-product rebuild candidate. The consumer
pins the immutable `@rill/standard@0.1.42` GitHub Release archive in
`bun.lock` with Bun package integrity
`sha512-miWPAX3/V8c7jYGRjHsWJs2osnaJ/1xwpsyu+4hvl+iwy14K7d2KG2M+0S5c7BLfrzqa4kLW72+4zKJHBR/UhA==`;
the verified archive SHA-256 is
`50d7761db1cc243f2a4d9f8341fdf437a4d1c4b9e286b7088ff4e970caa7a790`.

## Current delivery

| Metric | Value |
| --- | --- |
| Elapsed time | Not measured |
| Accepted features | Stable OpenWrt v25.12.7 build contract and AN8855 single-UBI patch; pinned feeds and TurboACC setup; OpenClash APK build; TurboACC, MaoFan, Tailscale, ttyd and UPnP defaults; upstream acknowledgements; Pinned Rill Standard v0.1.42 archive with Bun lockfile; commitlint integration; draft/acceptance evidence gates; SemVer release contract; Chinese README mirror; rebuild evidence gate implementation |
| Retries | 1 changed-hypothesis repair; no repeated same-cause repair attempts |
| Rework | 3 candidate refinements after review and Owner corrections |
| Owner interventions | 5 direct instructions/corrections, including stable channel, requested packages, Rill v0.1.42 rebuild, SemVer v0.1.0 release and Chinese README |
| Required outcomes | 17 Standard outcomes: 15 PASS and 2 external outcomes UNVERIFIED for strict acceptance; no failures recorded |
| Maintenance burden | Medium: one pinned Bun governance dependency set, Standard evidence adapters and tests; firmware build dependencies remain separate |

The candidate passed local repository/rebuild gates and hosted CI, and PR #2
was merged. Release `v0.1.0` was published and its downloaded assets were
verified against the release checksum file. See
[rebuild-evidence.md](rebuild-evidence.md) for the baseline inventory,
structural map and recovery evidence.

### Checks and artifacts observed so far

| Check or artifact | Result | Evidence |
| --- | --- | --- |
| Stable preparation and full build | PASS | Clean stable source at repo commit `1d6be50`; kernel, images, OpenClash APK, manifest and checksums were produced. Initramfs FIT is 22,625,008 bytes and passes the 26 MiB gate. |
| Build artifacts | PASS | `build/out-stable/` contains factory UBI, sysupgrade image, `stable-luci-app-openclash-0.48.002.apk`, `build-manifest.json` and `SHA256SUMS.txt`; build manifest repository SHA is `1d6be50eb48111c184531f8e043f0a9d1c498f13`. All three `SHA256SUMS.txt` entries verify. |
| SemVer release implementation | PASS | `scripts/publish-release` requires SemVer 2.0.0 `vMAJOR.MINOR.PATCH`, rejects malformed tags before staging, supports prerelease/build metadata, and treats tags/releases as immutable. Tag validation cases were exercised locally. |
| v0.1.0 GitHub Release | PASS | [Release](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases/tag/v0.1.0) is immutable, targets build commit `a8348ebbf33eebde03fc08bba4d20356840be4f6`, and includes both firmware images, OpenClash APK, manifest and checksums. All downloaded assets pass `SHA256SUMS.txt`. |
| v0.1.1 GitHub Release | PASS | [Release](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases/tag/v0.1.1) targets build commit `1d6be50eb48111c184531f8e043f0a9d1c498f13` and contains both firmware images, the OpenClash APK, `manifest-stable.json` and `SHA256SUMS.txt`. Published under an explicit Owner waiver of the missing independent review. |
| Whole-product rebuild gate | PASS | Candidate `1d6be50` covers all 28 baseline paths and retires 24 legacy blobs; all six rebuild-gate tests passed. |
| Fallback recovery tag | PASS | Annotated `fallback/rebuild-2026-12-24` pushed and verified from a fresh clone to baseline `d9c70f5faf5744908b80d2501abfc7133c293661`. |
| Independent review | UNVERIFIED (Owner-waived) | PR #6 was merged by the repository owner with no GitHub review record: the reviews API returned none and `reviewDecision` is empty. The Owner explicitly waived this outcome on 2026-12-24 to release `v0.1.1`; no approval evidence exists. |
| Hosted CI | PASS | PR #6 head `1d6be50eb48111c184531f8e043f0a9d1c498f13`: Commit policy, Project validation, Pull Request contract, Repository gates, Rill Standard acceptance and Semgrep all passed. |

### Rill Standard outcome matrix

| Outcome | Consumer-native implementation | Evidence | Status |
| --- | --- | --- | --- |
| Owner communication and decisions | Native structured decisions and concise Chinese reports | This record and `docs/reference/rebuild-evidence.md` | PASS |
| Environment discovery | Repository scripts, workflows, hooks and installed Standard inspected | `AGENTS.md`; `scripts/README.md` | PASS |
| Presentation contract | English README, Chinese mirror, docs portal, index, format and link checks | `README.md`; `README.zh-CN.md`; `INDEX.md`; `docs/README.md` | PASS |
| Documentation contract | Authoritative ownership, language mirror and synchronized navigation | `AGENTS.md`; README files; docs portal; index | PASS |
| Format and link checks | Native deterministic format/link checks in repository validation and CI | `scripts/check-format`; `scripts/check-links`; `scripts/repository-check` | PASS |
| Distributed commit policy | Pinned Standard commitlint config in local hook and CI | `commitlint.config.mjs`; `.githooks/commit-msg`; `scripts/commit-policy-check` | PASS |
| PR body contract | `Summary` and `Validation` headings; no mandatory Issue reference | `scripts/pull-request-check`; `.github/workflows/pull-request.yml` | PASS |
| Delivery metrics | Required metrics and complete 17-outcome map | This file; `standard-evidence.json` | PASS |
| Hook safety | Native commit hook delegates to commitlint | `.githooks/commit-msg`; `commitlint.config.mjs` | PASS |
| Build/release behavior | Stable v25.12.7 build and SemVer immutable release entrypoints | Clean build at `1d6be50` produced verified artifacts; Release `v0.1.0` targets `a8348ebbf33eebde03fc08bba4d20356840be4f6` and its downloaded assets pass SHA-256 verification | PASS |
| Recovery and limitations | Annotated fallback tag on replaced baseline and documented recovery command | `fallback/rebuild-2026-12-24`; fresh-clone resolution to `d9c70f5faf5744908b80d2501abfc7133c293661` | PASS |
| Rill Standard toolchain | Immutable v0.1.42 archive integrity in `bun.lock`; installed with pinned Bun | `package.json`; `bun.lock`; this file | PASS |
| External plugin delivery | Pinned OpenWrt feeds and TurboACC setup in stable preparation | Stable prepare-only result and build manifest | PASS |
| Core toolchain | Canonical v0.1.42 pins recorded; host deviations stated without claiming installation | `standard-evidence.json`; host inventory and this file | PASS |
| Rebuild structure | Whole-product baseline/candidate tree gate and failure tests | Candidate `1d6be50`; 28 baseline paths covered; 24 legacy blobs retired; six tests passed | PASS |
| Independent review | Exact-head approval from a non-author reviewer | No GitHub review record for PR #6 head `1d6be50`; owner merged without one | UNVERIFIED |
| Hosted CI | Repository gates and commit policy pass on exact pushed candidate | PR #6 head `1d6be50eb48111c184531f8e043f0a9d1c498f13`; all six hosted checks passed | PASS |

### Gate and recovery limits

- The draft delivery gate allows only the external `independent-review` and
  `hosted-ci` outcomes to remain unverified. Rebuild structure and recovery
  must pass before draft transport. Strict acceptance requires all outcomes to
  pass and an exact-head approval from someone other than the PR author.
- `scripts/publish-release` validates SemVer 2.0.0 tags and confines staging to
  `build/release-<tag>`. It checks immutability before staging, verifies any
  existing remote tag against the build manifest repository SHA, and uses a
  temporary directory for dry runs. These implementation checks do not prove a
  release was published.
- The preserved `main` baseline includes an older commit whose body violates
  the imported Standard's 100-character body-line rule. The PR job validates
  commits introduced by the task branch; baseline history remains unchanged.
- `@rill/standard` is a repository-governance dependency. OpenWrt firmware compilation does not use Bun or Node.js governance dependencies.
- Stable preparation emitted unrelated missing/recursive dependency warnings
  while indexing the broad small-package feed; requested selections and
  `make defconfig` passed. The pinned TurboACC setup script clones its default
  branch internally, so copied payload files may drift independently of that
  script revision.
- The first full stable compile failed in `target/linux/compile`: TurboACC's
  kernel hack enabled `NF_CONNTRACK_CHAIN_EVENTS` without its dependency, while
  package Kernel-Config forced `CONFIG_NF_CONNTRACK_EVENTS=y`. The build input
  now declares the child symbol off after setup, retaining upstream plain flow
  offloading. Clean builds completed at `a8348eb` and again at `1d6be50` for
  the v0.1.1 candidate.
- PR #6 (`1d6be50`) was merged by the repository owner without a GitHub review
  record. Hosted checks passed, but the Standard's exact-head non-author
  approval outcome remains UNVERIFIED. On 2026-12-24 the Owner explicitly
  authorized releasing `v0.1.1` without it; the waiver is recorded here and the
  outcome is not reported as satisfied.
- Physical flashing and recovery acceptance remain outstanding. Built images
  establish compilation, not device behaviour. In particular, the open
  first-boot setup Wi-Fi and the ttyd/UPnP shutdown are verified only by unit
  tests and packaged-script inspection, not on hardware.
