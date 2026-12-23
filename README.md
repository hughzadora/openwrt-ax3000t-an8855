# OpenWrt AX3000T (AN8855)

![CI](https://github.com/HughZadora/openwrt-ax3000t-an8855/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/license-GPL--2.0-blue.svg)

Build reproducible OpenWrt mainline firmware for the Xiaomi Mi Router AX3000T
with the AN8855 switch variant. The project produces a single-UBI firmware
target for stock U-Boot, includes Tailscale and its community LuCI app, the
TurboACC LuCI app, and the MaoFan theme/dashboard as the default theme, and
publishes OpenClash as a separate package so the initramfs remains within the
bootloader limit.

## Important warning

This firmware is for the **AX3000T AN8855 hardware variant**. Do not flash it
to an unrelated AX3000T variant. The AN8855 target uses a single UBI layout;
the standard dual-partition target can boot into recovery or fail to persist.
Flashing firmware can permanently damage a router. Keep a recovery path and
verify the exact hardware before proceeding.

## Supported builds

One repository control branch (`main`) builds one upstream source channel:
OpenWrt `main`. The channel is an input, not a long-lived repository branch.

| Channel | Upstream branch | Target handling |
| --- | --- | --- |
| `main` | OpenWrt `main` | Applies the repository AN8855 patch set (`patches/main/`) at the exact SHA recorded in `patches/VERIFIED_COMMIT` (static recovery lock). |

Upstream provides the AN8855 switch driver but no single-UBI board target, so
the board target stays a downstream delta (see `patches/README.md` for the
ownership ledger). The former `openwrt-24.10` channel was retired.

> **Note:** `main`-channel builds are OpenWrt snapshots by design: they
> compile upstream OpenWrt `main` at the locked SHA, which is why the
> version string is a snapshot. After flashing, LuCI and
> `/etc/openwrt_release` report `SNAPSHOT rXXXX` instead of a stable
> version number -- this is expected, not a flash failure.
> Snapshot is the only supported channel because the AN8855 switch support
> and related Filogic fixes are newest on `main`. See the
> [development guide](docs/development/guide.md) for details.

The build includes Tailscale, `luci-app-tailscale-community`, the TurboACC
LuCI application, the MaoFan theme and dashboard (MaoFan is the default LuCI
theme), LuCI, `luci-compat`, networking and diagnostic packages, WireGuard,
QoS modules, zram, and a curated filesystem/module set. OpenClash is built
separately as a standalone package. APK distfeeds use the USTC OpenWrt
snapshot mirror by default.

## Quick start

### Requirements

- Linux x86_64 or WSL2
- At least 8 GB RAM and 80 GB free disk space
- Bash, Git, curl, Python 3.8+ (repository validation checks), and a working
  OpenWrt build environment
- Network access during preparation for upstream feeds, the MaoFan feed and the
  TurboACC setup script
- Optional proxy for domestic downloads:
  `export ALL_PROXY=socks5h://host:port`

### Prepare and build

```sh
git clone https://github.com/HughZadora/openwrt-ax3000t-an8855.git
cd openwrt-ax3000t-an8855

# Validate the mainline contract without compiling (resolve, patch,
# feeds, TurboACC setup, defconfig). Needs git/patch/curl/standard shell.
./scripts/build-firmware --channel main --prepare-only

# Or run the full build (needs the OpenWrt toolchain; takes hours).
./scripts/build-firmware --channel main
```

Preparation runs the upstream TurboACC setup script in the source tree and
adds the MaoFan package feed before seeding the configuration. The seed sets
TurboACC, `luci-app-tailscale-community`, the MaoFan theme/dashboard packages
and the USTC APK mirror; first-boot defaults activate MaoFan as the default
theme.

`scripts/build-firmware` is the single repository-native build entrypoint.
Firmware is built locally; CI runs only the cheap project gates. Upstream
source and build trees live under `build/` (ignored state).

The first full build may take several hours and requires substantial disk space.

## Build outputs

Firmware images, the OpenClash package, checksums, and a build manifest
are collected under:

```text
build/out-main/
```

Asset names carry the `main` prefix (`main-...`). The directory contains:

- `main-*-initramfs-factory.ubi` -- temporary RAM boot image;
- `main-*-squashfs-sysupgrade.bin` -- persistent sysupgrade image;
- `main-luci-app-openclash*.apk` -- OpenClash package;
- `SHA256SUMS.txt`;
- `build-manifest.json` -- channel, upstream branch, exact upstream SHA,
  repository SHA, timestamps.

## Flashing

The recommended sequence is initramfs first, then persistent sysupgrade:

```sh
# From the stock/recovery system.
scp openwrt-*-initramfs-factory.ubi root@192.168.31.1:/tmp/
ssh root@192.168.31.1 \
  'mtd -f write /tmp/openwrt-*-initramfs-factory.ubi ubi && reboot'

# After the router boots the RAM system.
scp openwrt-*-squashfs-sysupgrade.bin root@192.168.31.1:/tmp/
ssh root@192.168.31.1 \
  'sysupgrade -n /tmp/openwrt-*-squashfs-sysupgrade.bin'
```

After the first boot, set a root password and configure Wi-Fi encryption before
connecting the router to an untrusted network. Install OpenClash separately:

```sh
scp luci-app-openclash-* root@192.168.31.1:/tmp/
ssh root@192.168.31.1 \
  'apk add /tmp/luci-app-openclash-* luci-compat'
```

## Repository layout

```text
patches/                         Mainline AN8855 delta + ownership ledger
scripts/build-firmware           Repository-native build entrypoint
scripts/publish-release          Publish locally built firmware as one release
scripts/check-image-size.sh      Initramfs size validation
scripts/generate-config-seed.sh  Reproducible package/config seed
scripts/inject-firstboot-defaults.sh  First-boot defaults
scripts/check-format             Tracked text formatting check
scripts/check-links              Relative Markdown link check
scripts/commit-msg-check         Commit message policy check
scripts/commit-policy-check      Commit range policy check
scripts/repository-check         Combined project-native gate
docs/                            Durable development/operations references
docs/README.md                   Documentation portal and presentation contract
.github/workflows/               Cheap project gates and the PR contract
.githooks/commit-msg             Native Git commit-msg hook
build/                           Ignored upstream source/build/output trees
```

## Common commands

| Task | Command |
| --- | --- |
| Validate repository | `./scripts/repository-check` |
| Check formatting and links | `./scripts/check-format && ./scripts/check-links` |
| Enable the native commit hook | `git config core.hooksPath .githooks` |
| Validate mainline contract (no compile) | `./scripts/build-firmware --channel main --prepare-only` |
| Full build | `./scripts/build-firmware --channel main` |
| Configure packages | `cd build/upstream-main && make menuconfig` |
| Compile OpenClash | `cd build/upstream-main && make package/feeds/openclash/luci-app-openclash/compile V=s` |
| Validate initramfs size | `STRICT=1 scripts/check-image-size.sh build/upstream-main/bin/targets/mediatek/filogic` |
| Publish a release | `./scripts/publish-release --dry-run` then `./scripts/publish-release` |

## Building and releasing

Firmware is built locally with `scripts/build-firmware` and published with
`scripts/publish-release`. Automatic GitHub Actions firmware builds are
retired: the round-trip debug cycle was too long, so a periodic local build
is preferred.

```sh
./scripts/build-firmware --channel main
./scripts/publish-release   # tag defaults to the current UTC month (vYY.MM)
```

`scripts/publish-release` stages the mainline images, OpenClash package and
build manifest, writes `SHA256SUMS.txt`, and creates one immutable GitHub
Release targeting the commit recorded in the build manifest. It refuses to
overwrite an existing tag, and `--dry-run` verifies the inputs without
publishing anything.

A release means **built**, never physically accepted -- see the manual
acceptance contract in the release notes before flashing anything.

GitHub Actions defines the cheap project-native gates (`repository-check`,
patch-ledger consistency, entrypoint contract), the commit-policy gate and the
PR body contract. Firmware is never compiled in hosted CI.

### Contribution contract

Commits follow Conventional Commits with non-empty `Why:` and `How:` body
sections. Enable the native hook once per clone:

```sh
git config core.hooksPath .githooks
```

The same policy runs in the `Commit policy` CI job. See the
[development guide](docs/development/guide.md) for the full workflow.

## Constraints

- The stock bootloader requires the AN8855 single-UBI layout.
- The initramfs FIT image must remain at or below 26 MiB.
- OpenClash is intentionally not included in the firmware image.
- The standard AX3000T/MT7531 target is not interchangeable with this target.
- Only the OpenWrt mainline snapshot channel is supported; `openwrt-24.10`
  builds were retired.
- TurboACC setup and the MaoFan feed are fetched from upstream `main` during
  preparation; pin their upstream revisions if a fully frozen rebuild is
  required.
- OpenWrt source and build outputs are local ignored artifacts, not repository
  state.
- Real household/office network topology and live router state belong to the private Homelab source of truth, not this public firmware repository.

## Documentation

- [Documentation portal](docs/README.md) — authoritative ownership, language
  contract and navigation
- [Development guide](docs/development/guide.md)
- [Router operations](docs/operations/home-router.md)
- [Router firmware reference](docs/reference/router-state.md)
- [Delivery metrics and rebuild evidence](docs/reference/delivery-metrics.md)
- [Patch ownership ledger](patches/README.md)
- [Script entrypoints](scripts/README.md)

## License

GPL-2.0, consistent with OpenWrt.

## Validation

Run the project-native repository validation locally:

```sh
./scripts/repository-check
```

It runs required-file checks, shell/Python syntax checks, SHA-pinned external
Action checks, tracked-output checks, formatting checks (`scripts/check-format`)
and relative Markdown link checks (`scripts/check-links`). Commit policy is
enforced by the native hook and the hosted `Commit policy` CI job.
