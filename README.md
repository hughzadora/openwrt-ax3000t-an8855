# Xiaomi Mi Router AX3000T (AN8855)

OpenWrt 25.12.7 source tree and firmware for the AX3000T variant with the AN8855 switch and a **single UBI partition**.

[![Latest release](https://img.shields.io/github/v/release/hughzadora/openwrt-ax3000t-an8855?label=firmware)](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases)
[![Repository checks](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/checks.yml)
[![OpenWrt 25.12.7](https://img.shields.io/badge/OpenWrt-25.12.7-00a2e8)](https://github.com/openwrt/openwrt/tree/v25.12.7)

[Downloads](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases) · [Build](#build) · [Recovery](#recovery) · [简体中文](README.zh-CN.md)

> [!CAUTION]
> **The AN8855 switch does not identify the flash layout.** These images are only for the AX3000T with the single UBI partition. Do not use them on stock dual-UBI or `ubootmod` variants. Confirm the board identity and partition map before writing flash.

## Downloads

Download from [GitHub Releases](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases). Match the device name and verify `SHA256SUMS.txt` before use.

| Artifact | Purpose | Intended use |
| --- | --- | --- |
| `…-initramfs-kernel.bin` | Temporary RAM boot | Test a matching board without installing firmware |
| `…-initramfs-factory.ubi` | UBI container carrying the initramfs | Use only with a separately verified first-install procedure for this exact layout |
| `…-squashfs-sysupgrade.bin` | Persistent system upgrade | Upgrade an already installed matching single-UBI system |
| `…-packages-apk.zip` | Separately built APK files | Optional OpenWrt 25.12 packages; contents are `.apk`, not `.ipk` |

The initramfs FIT warns above 25 MiB and the build fails above 26 MiB. The enclosing factory UBI is larger; the loader limit applies to the FIT.

## Firmware profile

[`ax3000t.config`](ax3000t.config) is the configuration baseline. It selects Bootstrap LuCI, TurboACC, Tailscale Community and UPnP. OpenClash and ttyd are built as separate APK packages and are not installed in the firmware image. The release manifest is the definitive package list for a specific build.

## Build

Build from a clean Linux checkout as a non-root user. Install the [OpenWrt build prerequisites](https://openwrt.org/docs/guide-developer/toolchain/install-buildsystem), including `autoconf`, `automake` and `libtool`. Feed revisions are pinned in [`feeds.conf.default`](feeds.conf.default).

```sh
./scripts/feeds update -a
./scripts/feeds install -a
cp -n ax3000t.config .config
make defconfig
make menuconfig
make -j2

cd bin/targets/mediatek/filogic
sha256sum -c sha256sums
```

Keep target `mediatek/filogic`, the AX3000T AN8855 single-UBI device, XZ initramfs and squashfs root filesystem. Keep `dnsmasq-full` with DHCPv6; do not also select `dnsmasq` or `dnsmasq-dhcpv6`. Use fresh pinned feeds and do not edit generated `build_dir` files.

## Recovery

Before writing flash:

1. Compare `ubus call system board` with the device-specific compatible in the [AN8855 device tree](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts).
2. Independently verify the actual partition map and back up configuration.
3. Confirm a recovery method known to work with this hardware and bootloader.

Use `…-squashfs-sysupgrade.bin` only from the matching installed single-UBI system. Do not force an image or use sysupgrade for initial conversion. Stop if device identity, layout, image type or recovery method is uncertain. A Git checkout cannot restore flash. See the [OpenWrt sysupgrade guide](https://openwrt.org/docs/guide-user/installation/generic.sysupgrade) for general behavior; device-specific compatibility still applies.

## Source map

The repository keeps the upstream OpenWrt build tree intact. Device-specific implementation is concentrated in these paths:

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
