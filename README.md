# OpenWrt AX3000T (AN8855)

Reproducible OpenWrt **stable release** firmware for the Xiaomi Mi Router
AX3000T **AN8855 switch variant**. It produces a stock-U-Boot single-UBI image
with Tailscale, TurboACC, ttyd terminal, UPnP, the Tailscale community LuCI
app and the MaoFan theme/dashboard as the default LuCI theme; OpenClash is
published as a separate `.apk` package to stay within the 26 MiB initramfs FIT
limit.

![CI](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/license-GPL--2.0-blue.svg)
[License](#license) · [Documentation portal](docs/README.md) ·
[Repository index](INDEX.md) · [Development guide](docs/development/guide.md) ·
[简体中文](README.zh-CN.md)

## Table of Contents

- [Compatibility warning](#compatibility-warning)
- [About](#about)
- [Requirements](#requirements)
- [Install and first build](#install-and-first-build)
- [Capabilities](#capabilities)
- [Build outputs and flashing](#build-outputs-and-flashing)
- [Configuration contract](#configuration-contract)
- [Common commands](#common-commands)
- [Releasing](#releasing)
- [Repository structure](#repository-structure)
- [Contribution and verification](#contribution-and-verification)
- [Limitations](#limitations)
- [Acknowledgements](#acknowledgements)
- [Documentation](#documentation)
- [License](#license)

## Compatibility warning

This firmware is for the **AX3000T AN8855 hardware variant only**. Do not flash
it to an unrelated AX3000T variant: the AN8855 target uses a single UBI layout,
while the stock target uses dual partitions. Flashing the wrong layout can
boot into recovery or permanently damage the router. Verify the exact hardware
and keep a recovery path before proceeding. See
[router-state.md](docs/reference/router-state.md) for layout and upgrade rules.

## About

This repository exists to produce reproducible OpenWrt stable firmware for one
specific hardware variant: the Xiaomi Mi Router AX3000T with the AN8855 switch.
It is maintained as a downstream build contract, not a fork of OpenWrt: upstream
stable releases remain the baseline, and only the AN8855 single-UBI board
support is kept as a local delta (see [patches/README.md](patches/README.md)).
Real household/office network topology and live router state belong in the
private Homelab repository, not here.

## Requirements

- Linux x86_64 or WSL2
- At least 8 GB RAM and 80 GB free disk space
- Bash, Git, curl, Python 3.8+ (repository validation checks), and a working
  OpenWrt build environment (see [development guide](docs/development/guide.md))
- Network access during preparation for upstream feeds, the MaoFan feed and the
  TurboACC setup script
- Optional proxy for domestic downloads:
  `export ALL_PROXY=socks5h://host:port`

## Install and first build

```sh
git clone https://github.com/HughZadora/openwrt-ax3000t-an8855.git
cd openwrt-ax3000t-an8855

# Validate the stable contract without compiling (resolve, patch, feeds,
# TurboACC setup, defconfig). Needs git/patch/curl/make and standard shell;
# preparation also runs the fetched OpenWrt feeds script.
./scripts/build-firmware --channel stable --prepare-only

# Or run the full build (needs the OpenWrt toolchain; takes hours).
./scripts/build-firmware --channel stable
```

Expected result of `--prepare-only`: `[build-firmware:stable] prepare-only:
contract validated (resolve+prepare+defconfig), no compilation`, with the
resolved upstream SHA and repository SHA. No firmware image is produced.

Upstream source and build trees live under ignored `build/` state. The first
full build may take several hours and requires substantial disk space.

## Capabilities

One repository control branch (`main`) selects one upstream source channel:
OpenWrt stable release `v25.12.7`, pinned to the peeled commit in
[patches/VERIFIED_COMMIT](patches/VERIFIED_COMMIT). Upstream provides the
AN8855 switch driver but no single-UBI board target, so
[patches/stable/0001-add-an8855-target.patch](patches/stable/0001-add-an8855-target.patch)
and the shared DTS stay downstream deltas (see the
[patch ledger](patches/README.md)). The former mainline snapshot channel was
retired.

| Capability | Implementation | Source of truth |
| --- | --- | --- |
| AN8855 single-UBI target | `patches/stable/` + `patches/common/` | [patches/README.md](patches/README.md) |
| TurboACC LuCI application | Pinned `add_turboacc.sh` run in prepare; flow offloading, BBR CCA and fullcone NAT | [scripts/build-firmware](scripts/build-firmware) |
| Tailscale + Tailscale community LuCI app | `tailscale` + `tokisaki-galaxy/luci-app-tailscale-community` | [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh) |
| ttyd terminal + UPnP IGD | `ttyd` / `luci-app-ttyd`, `miniupnpd-nftables` / `luci-app-upnp`; LAN-only with UPnP `secure_mode` retained | [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh), [scripts/inject-firstboot-defaults.sh](scripts/inject-firstboot-defaults.sh) |
| MaoFan default theme/dashboard | `huladabang/luci-theme-maofan` feed; `luci-theme-maofan`, `luci-app-maofan`, `maofan-data`, `maofan-stun`; first-boot UCI activates MaoFan | [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh), [scripts/inject-firstboot-defaults.sh](scripts/inject-firstboot-defaults.sh) |
| USTC stable APK mirror | `CONFIG_VERSION_REPO="https://mirrors.ustc.edu.cn/openwrt/releases/25.12.7"` with `CONFIG_IMAGEOPT` and `CONFIG_VERSIONOPT` | [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh) |
| OpenClash | Optional build from `kenzok8/small-package` as standalone `stable-luci-app-openclash*.apk`, not baked into the image | [scripts/build-firmware](scripts/build-firmware) |

`stable` builds report `OpenWrt 25.12.7` in LuCI / `/etc/openwrt_release`, not
`SNAPSHOT`. Set a root password over the trusted wired LAN before enabling or
using the ttyd terminal.
```mermaid
flowchart LR
    A[Stable source and pinned feeds] --> B[Prepare and configure]
    B --> C[Compile firmware and OpenClash APK]
    C --> D[Verify images and checksums]
    D --> E[Publish immutable GitHub Release]
```


## Build outputs and flashing

Firmware images, the OpenClash package, checksums and a build manifest are
collected under `build/out-stable/`:

- `stable-*-initramfs-factory.ubi` — temporary RAM boot image;
- `stable-*-squashfs-sysupgrade.bin` — persistent sysupgrade image;
- `stable-luci-app-openclash*.apk` — optional OpenClash package;
- `SHA256SUMS.txt`;
- `build-manifest.json` — channel, upstream tag/branch, exact upstream SHA,
  upstream feed SHAs, repository SHA, timestamps.

The recommended sequence is initramfs first, then persistent sysupgrade:

```sh
# From the stock/recovery system.
scp build/out-stable/stable-*-initramfs-factory.ubi root@192.168.31.1:/tmp/
ssh root@192.168.31.1 \
  'set -- /tmp/stable-*-initramfs-factory.ubi; [ "$#" -eq 1 ] && [ -f "$1" ] || exit 1; mtd -f write "$1" ubi && reboot'

# After the router boots the RAM system.
scp build/out-stable/stable-*-squashfs-sysupgrade.bin root@192.168.31.1:/tmp/
ssh root@192.168.31.1 \
  'sysupgrade -n /tmp/stable-*-squashfs-sysupgrade.bin'
```

After first boot, set a root password and configure Wi-Fi encryption before
connecting the router to an untrusted network. Do not expose ttyd or UPnP on
open Wi-Fi or WAN. Install OpenClash separately:

```sh
scp build/out-stable/stable-luci-app-openclash*.apk root@192.168.31.1:/tmp/
ssh root@192.168.31.1 'apk add /tmp/stable-luci-app-openclash*.apk luci-compat'
```

`sysupgrade -n` discards the previous configuration; confirm the target image
and recovery path before using it.

## Configuration contract

Configuration is generated from canonical scripts, not documented as a second
source of truth:

| Setting | Authoritative file | Scope and default | Reload / recovery |
| --- | --- | --- | --- |
| Target, compression, package selection, USTC stable APK mirror | [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh) | Build-time `.config.seed`; XZ initramfs, TurboACC, `luci-app-tailscale-community`, `ttyd`/`luci-app-ttyd`, `miniupnpd-nftables`/`luci-app-upnp`, MaoFan packages, `CONFIG_VERSION_REPO="https://mirrors.ustc.edu.cn/openwrt/releases/25.12.7"`; applied by `make defconfig` | Re-run `./scripts/build-firmware --channel stable --prepare-only`; adjust with `make menuconfig` in `build/upstream-stable` for local experiments |
| First-boot LAN IP, disabled Wi-Fi, MaoFan default theme, ttyd and UPnP | [scripts/inject-firstboot-defaults.sh](scripts/inject-firstboot-defaults.sh) | Injected into `package/base-files/files/etc/uci-defaults/99-router-home-custom`; LAN `192.168.31.1`/24, Wi-Fi radios disabled until secure credentials are configured, `luci.main.mediaurlbase='/luci-static/maofan'`, ttyd enabled on `@lan` port 7681, UPnP enabled on `lan` with `secure_mode=1` | Runs once on first boot; change UCI on the device or edit the seed script and rebuild |
| Upstream stable baseline | [patches/VERIFIED_COMMIT](patches/VERIFIED_COMMIT) | Exact peeled commit of `v25.12.7` read by `scripts/build-firmware`; `--upstream-sha` may only restate that lock or the released tag, never an arbitrary commit | Advance the lock in a reviewed commit after patch dry-run plus a successful channel build |

The seed enables `CONFIG_IMAGEOPT` and `CONFIG_VERSIONOPT` so `VERSION_REPO`
is embedded in `/etc/apk/repositories.d/distfeeds.list`. OpenWrt 25.12 uses
`.apk` packages, not `.ipk`/`opkg`.

Never put real SSIDs, passwords, PPPoE credentials, Tailscale identities or
private network inventory in these build inputs. Generic runtime configuration
patterns are in [home-router.md](docs/operations/home-router.md).

## Common commands

| Task | Command |
| --- | --- |
| Validate repository | `./scripts/repository-check` |
| Validate committed rebuild structure | `node scripts/rebuild-gate.mjs` |
| Check formatting and links | `./scripts/check-format && ./scripts/check-links` |
| Enable the native commit hook | `git config core.hooksPath .githooks` |
| Validate stable contract (no compile) | `./scripts/build-firmware --channel stable --prepare-only` |
| Full build | `./scripts/build-firmware --channel stable` |
| Configure packages | `cd build/upstream-stable && make menuconfig` |
| Compile OpenClash | `cd build/upstream-stable && make package/feeds/small_package/luci-app-openclash/compile V=s` |
| Validate initramfs size | `STRICT=1 scripts/check-image-size.sh build/upstream-stable/bin/targets/mediatek/filogic` |
| Publish a release | `./scripts/publish-release --tag v0.1.0 --dry-run` then `./scripts/publish-release --tag v0.1.0` |

## Releasing

Firmware is built locally with `scripts/build-firmware` and published with
`scripts/publish-release`. Automatic GitHub Actions firmware builds are
retired: hosted CI runs only cheap repository gates, the commit policy and the
PR body contract.

```sh
./scripts/build-firmware --channel stable
./scripts/publish-release --tag v0.1.0 --dry-run
./scripts/publish-release --tag v0.1.0
```

Release tags follow SemVer 2.0.0 as `vMAJOR.MINOR.PATCH`, with optional
`-PRERELEASE` and `+BUILD` suffixes; `--tag` is required so the version is
chosen deliberately. `scripts/publish-release` stages the stable images,
OpenClash package and build manifest, writes `SHA256SUMS.txt`, and creates one
immutable GitHub Release targeting the commit recorded in the build manifest.
Prerelease tags are published as GitHub prereleases. It refuses an existing
tag or release; `--dry-run` verifies the inputs without publishing.

A release proves **built artifacts**, never physical flash acceptance. Flash
only firmware that passed the manual acceptance contract in the release notes.

## Repository structure

See [INDEX.md](INDEX.md) for the complete selective repository map with path
responsibilities and verification/release entry points.

```text
INDEX.md                         Repository index (path ownership map)
README.md                        Product entry point
README.zh-CN.md                  Simplified Chinese README mirror
rebuild-evidence.json            Whole-product baseline dispositions
docs/                            Authoritative development/operations/reference docs
docs/README.md                   Documentation portal and presentation contract
patches/                         Stable AN8855 delta + ownership ledger
scripts/build-firmware           Repository-native build entrypoint
scripts/publish-release          Publish locally built firmware as one release
scripts/generate-config-seed.sh  Authoritative .config seed
scripts/inject-firstboot-defaults.sh  Authoritative first-boot UCI defaults
scripts/check-format             Tracked text formatting check
scripts/check-links              Relative Markdown link/anchor check
scripts/repository-check         Combined project-native gate
scripts/rebuild-gate.mjs         Whole-product rebuild structure gate
docs/reference/rebuild-evidence.md  Rebuild evidence and recovery record
.github/workflows/               Cheap hosted gates and PR contract
.githooks/commit-msg             Native Git commit-msg hook
build/                           Ignored upstream source/build/output trees
```

## Contribution and verification

Run the project-native repository validation locally before committing:

```sh
./scripts/repository-check
```

It checks required files, shell/Python syntax, executable bits, SHA-pinned
external Actions, tracked-output exclusion, formatting (`scripts/check-format`)
and relative Markdown links (`scripts/check-links`).

Commits follow Conventional Commits with non-empty `Why:` and `How:` body
sections, enforced by the pinned `@rill/standard` release. Install the repository
governance dependencies (they are separate from the firmware toolchain), then
enable the native hook once per clone:

```sh
npm ci
git config core.hooksPath .githooks
```

The same policy runs in the hosted `Commit policy` CI job; the PR body contract
requires `## Summary` and `## Validation`. See the
[development guide](docs/development/guide.md) for the full workflow and
[delivery-metrics.md](docs/reference/delivery-metrics.md) for the Standard
evidence matrix.

## Limitations

- Only the OpenWrt stable `v25.12.7` channel is supported; the mainline
  snapshot channel was retired.
- TurboACC setup script and feed commits are locked in `scripts/build-firmware`.
  The upstream setup script internally clones its default branch, so its copied
  TurboACC payload may not match the pinned setup-script revision.
- Full firmware compilation and physical flash acceptance are not proved by
  repository gates or `--prepare-only`.
- Real household/office network topology and live router state belong to the
  private Homelab source of truth, not this public firmware repository.

## Acknowledgements

This firmware builds on upstream work from:

- [OpenWrt](https://github.com/openwrt/openwrt) — base system, Filogic target
  and AN8855 switch driver (stable release `v25.12.7`)
- [kenzok8/small-package](https://github.com/kenzok8/small-package) —
  optional `luci-app-openclash` and additional packages
- [mufeng05/turboacc](https://github.com/mufeng05/turboacc) — TurboACC
  acceleration, fullcone NAT and kernel/firewall patches
- [huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan)
  — MaoFan LuCI theme and dashboard
- [tokisaki-galaxy/luci-app-tailscale-community](https://github.com/tokisaki-galaxy/luci-app-tailscale-community)
  — community Tailscale LuCI application
- [vernesong/OpenClash](https://github.com/vernesong/OpenClash) — OpenClash
  upstream maintained by the `small-package` feed

## Documentation

- [Documentation portal](docs/README.md) — authoritative ownership, language
  contract and presentation contract
- [Repository index](INDEX.md) — path responsibility map
- [Development guide](docs/development/guide.md)
- [Router operations](docs/operations/home-router.md)
- [Router firmware reference](docs/reference/router-state.md)
- [Delivery metrics and evidence](docs/reference/delivery-metrics.md)
- [Patch ownership ledger](patches/README.md)
- [Script entrypoints](scripts/README.md)

## License

GPL-2.0, consistent with OpenWrt.
