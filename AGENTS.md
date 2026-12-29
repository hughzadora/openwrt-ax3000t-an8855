# Repository contract

## Product

This is an OpenWrt 25.12.7 source tree for the Xiaomi Mi Router AX3000T with the AN8855 switch and **single UBI** flash layout. Only that variant is supported. The device-specific compatible and partition definition live in [`target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts`](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts). Do not use its images on the stock dual-UBI or `ubootmod` variants.

The initramfs FIT has a 25 MiB warning threshold and a 26 MiB hard build limit. This limit applies to the FIT, not to the enclosing UBI container. A successful build does not prove physical boot, port mapping, flash, upgrade or recovery acceptance.

## Source ownership

The upstream source baseline is `openwrt/openwrt` tag `v25.12.7` at `9b2171e9c4934faed2e074f9075c26686b55b505`. The OpenWrt root tree, build system, package metadata, tools, scripts, target definitions and inherited licenses remain upstream-owned. Do not remove or edit those paths without a concrete build or product reason.

Project-specific firmware inputs are:

- [`ax3000t.config`](ax3000t.config) and [`feeds.conf.default`](feeds.conf.default).
- Board DTS, Filogic image definition, board network script and NAND upgrade dispatch under `target/linux/mediatek/`.
- TurboACC packages under `package/turboacc/`.
- Full-cone package patches under the relevant `package/*/patches/` paths and kernel support under `target/linux/generic/`.
- First-boot defaults under `package/base-files/files/etc/uci-defaults/` and the firmware edition banner.

The portal, developer tools and workflows are not firmware inputs. Keep editor and devcontainer preferences local. Preserve `version` (revision fallback for source archives), `version.date` (source epoch), `COPYING` and `LICENSES/` from upstream.

See the [README source map](README.md#source-map) for the board-specific entry points.

## Build and release boundary

Use the native OpenWrt build system. Start from `ax3000t.config`; keep the expanded `.config`, feeds, downloads, build directories, staging output, `bin/` and logs local and ignored. Use fresh feeds at the pinned revisions. Do not copy old feed working trees into a build or edit generated files. Keep upstream pinned at v25.12.7 until the Owner changes that decision; an upstream update must merge the selected upstream branch and re-check affected package patches and device behavior. Do not add build wrappers, vendoring scripts, configuration generators or audit tooling. For DSA networking, keep the board switch ports on the expected bridge and do not substitute `eth0` for the bridge interface.

Release only Owner-driven artifacts built and verified from the exact merged source commit. Record the source commit, profile and feed revisions, then verify the device tree, image metadata, FIT size, manifest and SHA-256 sums against that build. Do not reuse an earlier build as evidence for a later merge. OpenWrt 25.12 packages use APK format; do not rename APK files to IPK. Build output and an immutable GitHub Release do not establish physical device acceptance. Record installed-device evidence separately. Never publish credentials, private network details or local configuration.

## Edition policy

Follow [SemVer 2.0.0](https://semver.org/spec/v2.0.0.html) for the project edition, not the upstream revision, package feeds or hardware revision. The compatibility contract covers the board ID, partition layout and upgrade path. During initial development increment PATCH for compatible fixes and maintenance, MINOR for features or breaks (reset PATCH and document migration). At and after 1.0.0 use MAJOR for incompatible changes, MINOR for compatible features and PATCH for compatible fixes. Never replace a released tag or its artifacts. Use `v` only as a display or Git tag prefix.

## Repository checks

- `./scripts/check-format` checks tracked text line endings, final newlines and trailing spaces.
- `./scripts/check-links` checks relative links in `README.md`, `README.zh-CN.md` and this file.
- `./scripts/check-device-contract` checks the first-boot service gate and the FIT 26 MiB boundary.
- `.github/workflows/checks.yml` runs repository shell syntax, owned-source whitespace, format/link checks, device-contract checks and commit policy for PR and main.
- `.github/workflows/checks.yml` checks the PR merge tree and validates commits in the PR base/head range.
- `.github/workflows/pull-request.yml` validates the PR body.

Commit subjects use Conventional Commits. Every non-merge commit includes non-empty `Why:` and `How:` sections. Enable the local hook with:

```sh
git config core.hooksPath .githooks
```

The CI check is authoritative for a PR. A commit written before hook installation still must pass CI.

## Licenses

The repository [`LICENSE`](LICENSE) applies only to project-owned material. Preserve OpenWrt [`COPYING`](COPYING), all upstream notices and component-specific licenses; this repository does not relicense them.
