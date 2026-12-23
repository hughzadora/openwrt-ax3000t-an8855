# scripts

Navigation: [Documentation portal](../docs/README.md) ·
[README.md](../README.md)

## Responsibility

Owns the repository-native build, release, configuration, and validation
entrypoints. Everything that compiles, publishes, or gates firmware is driven
from here, so local execution and any future CI use the same contract.

## Edit here

| Script | Role |
| --- | --- |
| `build-firmware` | Build entrypoint: resolve the mainline channel to an exact upstream SHA, prepare source/feeds/config (including the TurboACC setup script and MaoFan feed), compile, run the size gate, and write `main`-prefixed artifacts plus `build-manifest.json`. `--prepare-only` validates the contract without compiling. |
| `publish-release` | Publish locally built mainline firmware as one immutable GitHub Release: verifies the `main` assets and manifest, refuses to overwrite an existing tag, writes `SHA256SUMS.txt`, and targets the repository commit recorded in the manifest. `--dry-run` verifies without publishing. |
| `generate-config-seed.sh` | Writes the reproducible `.config` seed (target, initramfs compression, curated package set, TurboACC/MaoFan/Tailscale selections, USTC APK mirror) consumed by `build-firmware`. |
| `inject-firstboot-defaults.sh` | Installs the first-boot `uci-defaults` (LAN address, Wi-Fi enabled without a key, MaoFan default theme) into the prepared upstream tree. |
| `check-image-size.sh` | Enforces the 26 MiB initramfs FIT limit and prints the flashing manifest. Called by `build-firmware` with `STRICT=1`. |
| `check-format` | Python 3.8+ check: tracked text files for CRLF, missing final newline, missing files and trailing whitespace (patch context lines excluded). |
| `check-links` | Python 3.8+ check: relative Markdown links and anchors in tracked documentation, rejecting targets outside the repository. |
| `commit-msg-check` | Validates one commit message against Conventional Commits plus non-empty `Why:` and `How:` sections. |
| `commit-policy-check` | Validates all commit messages in a revision range using `commit-msg-check`; real merge commits are exempt. |
| `repository-check` | Combined project-native validation: required files, shell/Python syntax, executable bits, SHA-pinned external Actions (including list-form `uses:`), no tracked build output, format and link checks. |
| `pull-request-check` | PR body contract: references an issue and has `## Summary` and `## Validation` sections. |

The native Git hook `.githooks/commit-msg` delegates to `commit-msg-check`;
enable it with `git config core.hooksPath .githooks`. The hosted
`Commit policy` CI job runs `commit-policy-check` on the pushed or PR commit
range.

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
  are enforced locally and in CI; do not weaken them to pass a change.

## Maintenance

Update this README when a script is added, removed, or changes its contract,
and when `build-firmware`/`publish-release` usage changes materially. Keep the
per-script detail in the scripts themselves; this README is orientation only.
