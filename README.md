# OpenWrt for Xiaomi AX3000T AN8855

[简体中文](README.zh-CN.md) · [Build](#build) · [Images](#images) · [First boot](#first-boot) · [Upgrade-and-recovery](#upgrade-and-recovery) · [Releases](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases)

## About

This is a native [OpenWrt 25.12.7](https://github.com/openwrt/openwrt/tree/v25.12.7) source tree for the Xiaomi Mi Router AX3000T with the **AN8855 switch and single UBI layout**. The board identity is defined in the [device tree](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts); its UBI partition starts at `0x600000` and is `0x7000000` bytes long. AN8855 alone does not identify the flash layout.

Do not use these images on the stock dual-UBI or OpenWrt U-Boot (`ubootmod`) variants. The source tree and its build checks do not prove that a device has been identified correctly or that an image has passed physical testing. The latest published firmware is the historical [v0.1.1 release](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases/tag/v0.1.1); it predates this native source-tree integration. No newer release or physical-device acceptance is claimed here. Report repository defects through [GitHub Issues](https://github.com/hughzadora/openwrt-ax3000t-an8855/issues), and include the board ID, image filename and relevant build or device evidence without credentials or private network details.

## Images

| Image | Use | Boundary |
| --- | --- | --- |
| `*-initramfs-kernel.bin` | Temporary RAM boot for the matching board | The image recipe warns above 25 MiB and fails above the stock loader's 26 MiB FIT limit. It does not install firmware persistently. |
| `*-initramfs-factory.ubi` | Factory UBI container generated from the initramfs | Not a normal persistent sysupgrade image. Use for initial installation only with a separately verified procedure for this exact flash layout. |
| `*-squashfs-sysupgrade.bin` | Persistent upgrade from a matching installed single-UBI system | Not for another AX3000T layout, forced upgrades, or an unverified initial conversion. |

Build output is not a release. For a published release, verify its device name, manifest and checksums before use.

## Included software

The committed [`ax3000t.config`](ax3000t.config) is the build profile. It selects the Bootstrap LuCI theme, TurboACC, Tailscale Community and UPnP for the image. OpenClash and ttyd are selected as separate packages (`m`), not installed in the image. The generated build manifest is authoritative for a particular build; menuconfig changes can change these selections.

First-boot defaults enable secured UPnP and the Tailscale service. ttyd is not installed in the image; if you install it separately, review its access settings before enabling it. Review services before connecting the router to an untrusted network. No open setup Wi-Fi network is added by this project. The first-boot package setup changes official OpenWrt package URLs to the USTC mirror; see [`97-package-mirror`](package/base-files/files/etc/uci-defaults/97-package-mirror).

## Build

Use a clean checkout on Linux as a non-root user. Install the [OpenWrt build prerequisites](https://openwrt.org/docs/guide-developer/toolchain/install-buildsystem), including `autoconf`, `automake` and `libtool`. Feed revisions are pinned in [`feeds.conf.default`](feeds.conf.default). Use a fresh checkout if you want to start from the committed profile. `cp -n` below leaves any existing `.config` unchanged.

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

In menuconfig, keep target `mediatek/filogic` and device `xiaomi_mi-router-ax3000t-an8855`; keep the configured XZ initramfs and squashfs root filesystem. The profile uses `dnsmasq-full` with DHCPv6; do not select the separate `dnsmasq` or `dnsmasq-dhcpv6` packages with it. Do not copy old feed checkouts into a fresh build or edit generated `build_dir` files.

OpenWrt owns the source-tree structure and commands. Project-specific entry points are:

| Area | Source |
| --- | --- |
| Single-UBI partition and board identity | [AN8855 device tree](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts) |
| Image types and FIT size guard | [Filogic image definitions](target/linux/mediatek/image/filogic.mk) |
| DSA network and port setup | [board network script](target/linux/mediatek/filogic/base-files/etc/board.d/02_network) |
| NAND sysupgrade dispatch | [platform upgrade script](target/linux/mediatek/filogic/base-files/lib/upgrade/platform.sh) |
| Build selections and third-party sources | [`ax3000t.config`](ax3000t.config) and [`feeds.conf.default`](feeds.conf.default) |
| TurboACC and related packages | [`package/turboacc`](package/turboacc) |

[`AGENTS.md`](AGENTS.md) defines the ownership boundary and repository checks.

## First boot

Connect through an isolated wired LAN and confirm the device's board ID before changing network settings. The default LAN address follows OpenWrt's generated default, normally `192.168.1.1`. Set and securely store a unique root password, configure protected Wi-Fi, and review enabled services, especially UPnP and Tailscale. If you install ttyd separately, review its access settings before enabling it. Do not expose the management interface to an untrusted network.

## Upgrade and recovery

Before writing flash, confirm `ubus call system board` identifies `xiaomi,mi-router-ax3000t-an8855`, matching the device-specific compatible in the [device tree](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts), then independently verify the actual partition map. Back up configuration and have a recovery method known to work for this exact hardware and bootloader. If identity, layout, image type or recovery path is uncertain, stop.

Use `*-squashfs-sysupgrade.bin` only from a matching single-UBI installation. Do not force an image or use sysupgrade for an initial conversion. The factory UBI file is an initramfs boot container; the stock U-Boot loader limit applies to the FIT inside it, not to the UBI container's total size.

The [v0.1.1 release](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases/tag/v0.1.1) remains available as a historical download with published checksums. Its existence does not establish that it is a tested recovery image or that it can restore a device. Changing Git revisions cannot recover flash. Follow the [OpenWrt sysupgrade guidance](https://openwrt.org/docs/guide-user/installation/generic.sysupgrade) only where it applies to this exact device and image.

## Acknowledgments

This project is based on [OpenWrt](https://github.com/openwrt/openwrt/tree/v25.12.7). It also carries the earlier AX3000T board work and [TurboACC packages](package/turboacc/) with upstream author credits retained in their source files, including code from `llccd/netfilter-full-cone-nat` and `fullcone-nat-nftables/nft-fullcone`; OpenClash comes from [vernesong/OpenClash](https://github.com/vernesong/OpenClash), and its feed is [kenzok8/small-package](https://github.com/kenzok8/small-package). Their code retains its original licensing and attribution. TurboACC files retain the copyright notices naming Lean and ImmortalWrt contributors. The repository [`LICENSE`](LICENSE) applies only to project-owned material; OpenWrt's [`COPYING`](COPYING) and component licenses also apply.
