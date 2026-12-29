# OpenWrt for Xiaomi AX3000T AN8855

[简体中文](README.zh-CN.md) · [Build](#build) · [Recovery](#recovery) · [Releases](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases)

## About

This is the OpenWrt 25.12.7 source tree for **AN8855 with single UBI only**.
The [device tree](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts)
places 112 MiB at `0x600000`. Switch type alone does not establish layout.
Stock dual-UBI and `ubootmod` images are incompatible. The native tree is a
candidate, not a published or hardware-tested release.

## Build

Use a clean checkout on Linux as a non-root user. Install the [OpenWrt build prerequisites](https://openwrt.org/docs/guide-developer/toolchain/install-buildsystem),
including autoconf, automake and libtool. [Feed pins](feeds.conf.default) and the
[menuconfig seed](ax3000t.config) replace the old preparation scripts. `cp -n`
keeps an existing configuration; use a fresh checkout to reproduce the seed.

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

Keep `mediatek/filogic` → `xiaomi_mi-router-ax3000t-an8855`, XZ initramfs,
squashfs and `dnsmasq-full` with DHCPv6. Do not also select `dnsmasq` or
`dnsmasq-dhcpv6`. Start with clean feeds: an untracked `005` shadow patch
that forces `-lintl` breaks this profile. Do not edit `build_dir`.
The seed selects Bootstrap, [TurboACC](package/turboacc/), Tailscale and UPnP.
OpenClash and ttyd are separate APKs (`m`), not installed. Check the manifest.
On first boot use an isolated wired LAN at `192.168.1.1`, set a root password,
review enabled UPnP and configure protected Wi-Fi. No open setup AP is injected.

## Recovery

Before any write, check `ubus call system board` for `xiaomi,mi-router-ax3000t-an8855`
and verify the partition map independently. Back up configuration and retain a
working recovery path. Use `*-squashfs-sysupgrade.bin` only on the matching
single-UBI installation. Never force an upgrade or use it for initial conversion.
`*-initramfs-factory.ubi` is a temporary boot container, not a persistent upgrade.
The [recipe](target/linux/mediatek/image/filogic.mk) checks `*-initramfs-kernel.bin`
against the stock loader limit (warning above 25 MiB, failure above 26 MiB).
If layout or recovery is uncertain, stop. The [v0.1.1 fallback](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases/tag/v0.1.1)
retains the prior build and checksums. A Git checkout cannot restore flash.

## Acknowledgments

Based on [OpenWrt](https://github.com/openwrt/openwrt/tree/v25.12.7), the prior
AX3000T board patch, Lean’s TurboACC, `llccd/netfilter-full-cone-nat`,
`fullcone-nat-nftables/nft-fullcone`, [OpenClash](https://github.com/vernesong/OpenClash)
and [small-package](https://github.com/kenzok8/small-package). See [AGENTS.md](AGENTS.md)
for ownership and checks. [LICENSE](LICENSE) covers project work; upstream
[COPYING](COPYING) and component licenses remain in force.
