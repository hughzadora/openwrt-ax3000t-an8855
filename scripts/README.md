# scripts

Navigation: [Documentation portal](../docs/README.md) ·
[README.md](../README.md) · [Repository index](../INDEX.md)

## Responsibility

Owns the repository-native build, release, configuration, and validation
entrypoints. Everything that compiles, publishes, or gates firmware is driven
from here, so local execution and any future CI use the same contract.

## Edit here

| Script | Role |
| --- | --- |
| `build-firmware` | Build entrypoint: resolve the stable tag to an exact upstream SHA, prepare source/feeds/config (including the TurboACC setup script and MaoFan feed), compile, run the size gate, and write `stable`-prefixed artifacts plus `build-manifest.json`. `--prepare-only` validates the contract without compiling. |
| `publish-release` | Publish locally built stable firmware as one immutable GitHub Release: validates the SemVer 2.0.0 `vMAJOR.MINOR.PATCH` tag contract (optional `-PRERELEASE`/`+BUILD`, `--tag` required), verifies the `stable` assets and manifest, refuses an existing tag or release before staging anything, requires any remote tag to match the manifest `repo_sha`, writes `SHA256SUMS.txt`, and targets the repository commit recorded in the manifest. `--dry-run` verifies in a temporary directory without publishing. |
| `generate-config-seed.sh` | Writes the reproducible `.config` seed (target, initramfs compression, curated package set, optional OpenClash, TurboACC/MaoFan/Tailscale/ttyd/UPnP selections, USTC stable APK mirror) consumed by `build-firmware`. |
| `inject-firstboot-defaults.sh` | Installs the first-boot `uci-defaults` (LAN address, Wi-Fi disabled until secure credentials are configured, MaoFan default theme, LAN-only ttyd and UPnP) into the prepared upstream tree. |
| `check-image-size.sh` | Enforces the 26 MiB initramfs FIT limit and prints the flashing manifest. Called by `build-firmware` with `STRICT=1`. |
| `check-format` | Python 3.8+ check: tracked text files for CRLF, missing final newline, missing files and trailing whitespace (patch context lines excluded). |
| `check-links` | Python 3.8+ check: relative Markdown links and anchors in tracked documentation, rejecting targets outside the repository. |
| `commit-policy-check` | Validates all commit messages in a revision range with pinned `@commitlint/cli` and the directly imported Rill Standard configuration; real merge commits are exempt. |
| `standard-evidence-check.mjs` | Validates the complete `standard-evidence.json` outcome list and candidate identity, then calls `@rill/standard` `checkDeliveryGate` in draft or acceptance stage. |
| `standard-acceptance.mjs` | After repository gates pass, checks exact PR head and GitHub review state; runs draft transport while awaiting review and strict acceptance after current-head approval. In CI it reads the PR, reviews and evidence fetched by trusted workflow shell, so no token is present in the step that runs PR code. |
| `rebuild-gate.mjs` | Reads the authoritative `rebuild-evidence.json` dispositions, generates native Git baseline and candidate snapshots with `git ls-tree -r --full-tree`, and calls `@rill/standard` `checkRebuildGate` for whole-product rebuild structure. |
| `rebuild-gate.test.mjs` | Positive and negative rebuild gate tests: complete inventory pass, missing disposition, unchanged replacement, unauthorized retention, copied legacy blob and malformed config/commit. |
| `repository-check` | Combined project-native validation: required files, shell/Python syntax, executable bits, SHA-pinned external Actions (including list-form `uses:`), no tracked build output, format and link checks. |
| `pull-request-check` | PR body contract: requires `## Summary` and `## Validation` sections; no mandatory Issue reference. |

The native Git hook `.githooks/commit-msg` invokes the pinned `@commitlint/cli`
with `commitlint.config.mjs`, which imports `commitlintConfig` from
`@rill/standard`. Enable it with `git config core.hooksPath .githooks`. Hosted
CI runs the same range policy and the draft `checkDeliveryGate`; strict
acceptance is required before landing.

## Boundaries

- `build-firmware` is the only supported build path. Do not add a second build
  framework or duplicate its channel logic elsewhere.
- Builds never mutate the repository: no `VERIFIED_COMMIT` updates, no release
  commits. `publish-release` is a separate, explicit publication step.
- Never export variable names OpenWrt's Makefiles define (`PATCH_DIR`,
  `FILES_DIR`, `KDIR`); a collision silently redirects kernel patch paths.
- Keep generated state under the ignored `build/` tree, not in the repository.
- Do not hardcode personal environment values; the seed and first-boot
  defaults stay generic.
- Presentation checks (`check-format`, `check-links`) and commit-policy checks
  are enforced locally and in CI. Rill Standard's Conventional Commit rules
  apply to new commits; preserved baseline commits are not rewritten, and PR CI
  checks only the task branch's new commits.

## Maintenance

Update this README when a script is added, removed, or changes its contract,
and when `build-firmware`/`publish-release` usage changes materially. Keep the
per-script detail in the scripts themselves; this README is orientation only.
