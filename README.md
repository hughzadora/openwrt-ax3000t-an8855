# Xiaomi Mi Router AX3000T (AN8855)

OpenWrt 25.12.7 source tree and firmware for the AX3000T variant with the AN8855 switch and a **single UBI partition**. Only that variant is supported.

[![Latest release](https://img.shields.io/github/v/release/hughzadora/openwrt-ax3000t-an8855?label=firmware)](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases)
[![Repository checks](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/checks.yml)
[![OpenWrt 25.12.7](https://img.shields.io/badge/OpenWrt-25.12.7-00a2e8)](https://github.com/openwrt/openwrt/tree/v25.12.7)

[Downloads](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases) · [Build](#build) · [Flash & first boot](#flash-first-boot) · [Operate & maintain](#operate-maintain) · [Recovery](#recovery) · [Release verification](#release-verification) · [简体中文](README.zh-CN.md)

> [!CAUTION]
> **The AN8855 switch model does not identify the flash layout.** These images are only for the AX3000T with the single UBI partition. Do not use them on stock dual-UBI or `ubootmod` variants. Confirm the board identity and partition map before writing flash.

## Contents

- [Product boundary](#product-boundary)
- [Downloads](#downloads)
- [Build](#build)
- [Flash & first boot](#flash-first-boot)
- [Operate & maintain](#operate-maintain)
- [Recovery](#recovery)
- [Release verification](#release-verification)
- [Source map](#source-map)
- [Acknowledgments and licenses](#acknowledgments-and-licenses)

## Product boundary

This repository keeps the upstream OpenWrt build tree intact (`openwrt/openwrt` tag `v25.12.7`, branch `openwrt-25.12`, commit `9b2171e9c`). Project-owned firmware inputs are `ax3000t.config`, `feeds.conf.default`, the board DTS, the Filogic image definition, the board network script, the NAND upgrade dispatch, TurboACC packages, full-cone package patches, kernel support under `target/linux/generic/`, first-boot defaults under `package/base-files/files/etc/uci-defaults/`, and this portal. Everything else is upstream and must not be edited without a stated reason (see [`AGENTS.md`](AGENTS.md)).

## Downloads

Download from [GitHub Releases](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases). Match the device name and variant, and verify `SHA256SUMS.txt` before use.

| Artifact | Purpose | Intended use |
| --- | --- | --- |
| `…-initramfs-kernel.bin` | Temporary RAM boot | Test a matching board without installing firmware |
| `…-initramfs-factory.ubi` | UBI container carrying the initramfs | Use only with a separately verified first-install procedure for this exact layout |
| `…-squashfs-sysupgrade.bin` | Persistent system upgrade | Upgrade an already installed matching single-UBI system |
| `…-packages-apk.zip` | Separately built APK files | Optional OpenWrt 25.12 packages; contents are `.apk`, not `.ipk` |
| `…-manifest` | Package list baked into the image | Verify what was actually selected for a release |

The initramfs FIT warns above 25 MiB and the build fails above 26 MiB. The enclosing factory UBI is larger; the loader limit applies to the FIT.

OpenWrt 25.12 packages use APK format. Do not rename `.apk` files to `.ipk`.

The firmware edition string follows Semantic Versioning 2.0.0 and is rendered once, from a single source (`package/base-files/Makefile` `PROJECT_VERSION`), into the native system info / banner / boot log. It is not maintained separately in release notes, banners or startup logs.

## Build

Build from a clean Linux checkout as a non-root user. Install the [OpenWrt build prerequisites](https://openwrt.org/docs/guide-developer/toolchain/install-buildsystem), including `autoconf`, `automake` and `libtool`. Feed revisions are pinned in [`feeds.conf.default`](feeds.conf.default).

```sh
./scripts/feeds update -a
./scripts/feeds install -a
cp -n ax3000t.config .config
make defconfig
make menuconfig
make -j"$(nproc)"
```

Keep target `mediatek/filogic`, device `xiaomi_mi-router-ax3000t-an8855` (AX3000T AN8855 single UBI), XZ initramfs and squashfs root filesystem. Keep `dnsmasq-full` with DHCPv6; do not also select `dnsmasq` or `dnsmasq-dhcpv6`. Use fresh pinned feeds and do not edit generated `build_dir` files.

```sh
cd bin/targets/mediatek/filogic
sha256sum -c sha256sums
```

Images land in `bin/targets/mediatek/filogic/`. Host build time varies with CPU count and memory; use dynamic parallelism (`make -j"$(nproc)"`) and lower it manually if the host is also running other compiles or memory pressure rises. Do not fix `-j2` as a default.

## Flash & first boot

Before writing flash:

1. Compare `ubus call system board` with the device-specific compatible in the [AN8855 device tree](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts).
2. Independently verify the actual partition map and back up configuration.
3. Confirm a recovery method known to work with this hardware and bootloader.

**First-install flashing is not verified for this hardware revision.** This repository provides images, but no UART, TFTP, WebUI or `dd`/`ubiformet` first-install procedure has been confirmed for the single-UBI AX3000T. Do not derive flash commands from image names or from similar models. Only write flash when you have an independently verified recovery route for this exact board.

Use `…-squashfs-sysupgrade.bin` only from the matching installed single-UBI system, after first boot. Do not force an image and do not use sysupgrade for initial conversion. Stop if device identity, layout, image type or recovery method is uncertain. A Git checkout cannot restore flash. See the [OpenWrt sysupgrade guide](https://openwrt.org/docs/guide-user/installation/generic.sysupgrade) for general behavior; device-specific compatibility still applies.

First-boot defaults install once when the new-network marker is present; they set the package-feed mirror and enable ttyd on LAN. They do not set Wi-Fi credentials, SSIDs, PPPoE credentials, Tailscale identities, private hostnames or local user paths — none of those are stored in this repository. Do not expose management services beyond a trusted LAN until you have completed first-boot setup.

## Operate & maintain

After first boot, reach LuCI over HTTPS at the LAN address assigned to `br-lan`, or SSH as `root`.

### Sysupgrade

To upgrade an installed matching single-UBI system, flash `…-squashfs-sysupgrade.bin` via LuCI (System → Backup / Flash Firmware) or `sysupgrade` over SSH. Configuration under `/etc/config` is kept only when the upgrade preserves the rootfs overlay; back up configuration first.

To reset to defaults without keeping configuration, use `sysupgrade -n`.

### Backup & restore

Back up `/etc/config` and any custom files before sysupgrade. Restore by copying them back after the new image boots, then restart affected services. There is no automated backup tooling in this image; keep your own copy.

### Package updates

OpenWrt 25.12 uses APK packages. Install optional packages from the pinned feeds (OpenClash, ttyd and related APKs are built separately as `…-packages-apk.zip`). Do not rename `.apk` to `.ipk`. Rebuilding or upgrading individual packages after release changes the installed system away from the exact merged-source build; re-verify the manifest after any package change.

## Recovery

**Recovery is not verified for this hardware revision.** This repository does not ship a UART, TFTP, WebUI recovery or serial console procedure for the single-UBI AX3000T, and it does not claim one.

If the device will not boot:
- Keep the previously working system disk / flash state available until the new image is confirmed.
- Confirm the board identity (`ubus call system board`) and partition map before any write.
- Use only a recovery route you have independently verified for this exact hardware and bootloader.

A Git checkout cannot restore flash. Do not attempt `dd`, `ubiformet`, TFTP or UART flashing without a verified procedure for this board revision.

## Release verification

Release artifacts are built and verified by the Owner from the exact merged source commit, not rebuilt by GitHub Actions. Before publishing:

1. Record the exact source commit, profile and feed revisions.
2. Verify the device tree, image metadata, FIT size, manifest and SHA-256 sums against that build.
3. Publish the images, manifest and `SHA256SUMS.txt` to the matching `v*` GitHub Release.
4. Redownload each attached asset and compare its SHA-256 against `SHA256SUMS.txt`.

Build output and an immutable GitHub Release do not establish physical device acceptance. Record installed-device evidence separately. Never publish credentials, private network details or local configuration.

## Source map

| Area | Source |
| --- | --- |
| Board identity and UBI partition | [Device tree](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts) |
| Image formats and FIT guard | [Filogic image definitions](target/linux/mediatek/image/filogic.mk) |
| DSA ports and network setup | [Board network script](target/linux/mediatek/filogic/base-files/etc/board.d/02_network) |
| NAND upgrade dispatch | [Platform upgrade script](target/linux/mediatek/filogic/base-files/lib/upgrade/platform.sh) |
| Package selection and feed pins | [`ax3000t.config`](ax3000t.config), [`feeds.conf.default`](feeds.conf.default) |
| Repository ownership and checks | [`AGENTS.md`](AGENTS.md) |

## Acknowledgments and licenses

Based on [OpenWrt 25.12.7](https://github.com/openwrt/openwrt/tree/v25.12.7). The tree includes earlier AX3000T board work, TurboACC and full-cone NAT code from `llccd/netfilter-full-cone-nat` and `fullcone-nat-nftables/nft-fullcone`. OpenClash is from [vernesong/OpenClash](https://github.com/vernesong/OpenClash), distributed through [kenzok8/small-package](https://github.com/kenzok8/small-package). Original notices and licenses remain with their respective components. This repository's [`LICENSE`](LICENSE) covers project-owned material; OpenWrt's [`COPYING`](COPYING) and component licenses also apply.

No personal machine data, credentials or real network configuration is stored in this repository. Release assets are generated outputs and are not part of the source tree.
