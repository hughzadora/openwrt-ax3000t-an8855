# 小米路由器 AX3000T（AN8855）

适用于搭载 AN8855 交换芯片、采用**单 UBI 分区**的 AX3000T 版本的 OpenWrt 25.12.7 源码树与固件。

[![最新发布](https://img.shields.io/github/v/release/hughzadora/openwrt-ax3000t-an8855?label=firmware)](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases)
[![仓库检查](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/checks.yml)
[![OpenWrt 25.12.7](https://img.shields.io/badge/OpenWrt-25.12.7-00a2e8)](https://github.com/openwrt/openwrt/tree/v25.12.7)

[下载](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases) · [编译](#编译) · [恢复](#恢复) · [English](README.md)

> [!CAUTION]
> **AN8855 交换芯片型号不能证明闪存布局。** 这些镜像只适用于采用单 UBI 分区的 AX3000T，不可用于原厂双 UBI 或 `ubootmod` 版本。写入闪存前必须确认板级身份与分区表。

## 下载

从 [GitHub Releases](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases) 下载。核对设备名称，并在使用前验证 `SHA256SUMS.txt`。

| 产物 | 用途 | 适用场景 |
| --- | --- | --- |
| `…-initramfs-kernel.bin` | 临时从内存启动 | 在匹配设备上测试，不安装固件 |
| `…-initramfs-factory.ubi` | 封装 initramfs 的 UBI 容器 | 仅按已单独核实、适用于该分区布局的首次安装流程使用 |
| `…-squashfs-sysupgrade.bin` | 持久化系统升级 | 升级已安装的匹配单 UBI 系统 |
| `…-packages-apk.zip` | 单独编译的 APK 文件 | OpenWrt 25.12 可选软件包；压缩包内容为 `.apk`，不是 `.ipk` |

initramfs FIT 超过 25 MiB 时会警告，超过 26 MiB 时构建失败。factory UBI 容器整体更大；加载器限制针对其中的 FIT。

## 固件配置

[`ax3000t.config`](ax3000t.config) 是配置基线，选择 Bootstrap LuCI、TurboACC、Tailscale Community 和 UPnP。OpenClash 与 ttyd 单独编译为 APK，不内置于固件。发布包中的 manifest 才是该版本实际软件清单。

## 编译

在 Linux 普通用户的干净检出目录中构建。安装 [OpenWrt 编译依赖](https://openwrt.org/docs/guide-developer/toolchain/install-buildsystem)，包括 `autoconf`、`automake` 和 `libtool`。Feed 版本固定在 [`feeds.conf.default`](feeds.conf.default)。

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

保留 target `mediatek/filogic`、AX3000T AN8855 单 UBI 设备、XZ initramfs 和 squashfs 根文件系统。保留带 DHCPv6 的 `dnsmasq-full`，不要同时选择 `dnsmasq` 或 `dnsmasq-dhcpv6`。使用固定且干净的 feeds，不要修改生成的 `build_dir` 文件。

## 恢复

写入闪存前：

1. 将 `ubus call system board` 的结果与 [AN8855 设备树](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts)中的设备专属 compatible 对照。
2. 独立核实实际分区表并备份配置。
3. 确认有适用于该硬件和 bootloader 的已知恢复方式。

仅可从匹配的已安装单 UBI 系统升级 `…-squashfs-sysupgrade.bin`。不可强刷，也不可用 sysupgrade 进行首次转换。若设备身份、分区布局、镜像类型或恢复方式有任何不确定，请停止操作。切换 Git 版本无法恢复闪存。一般行为见 [OpenWrt sysupgrade 指南](https://openwrt.org/docs/guide-user/installation/generic.sysupgrade)，设备与镜像仍须单独匹配。

## 源码导航

仓库保留 OpenWrt 原生构建源码树。设备专属实现集中在以下位置：

| 内容 | 源码 |
| --- | --- |
| 板级身份和 UBI 分区 | [设备树](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts) |
| 镜像格式和 FIT 限制 | [Filogic 镜像定义](target/linux/mediatek/image/filogic.mk) |
| DSA 端口和网络设置 | [板级网络脚本](target/linux/mediatek/filogic/base-files/etc/board.d/02_network) |
| NAND 升级分发 | [平台升级脚本](target/linux/mediatek/filogic/base-files/lib/upgrade/platform.sh) |
| 软件选择和 feed 固定版本 | [`ax3000t.config`](ax3000t.config)、[`feeds.conf.default`](feeds.conf.default) |
| 仓库归属与检查 | [`AGENTS.md`](AGENTS.md) |

## 致谢与许可

本项目基于 [OpenWrt 25.12.7](https://github.com/openwrt/openwrt/tree/v25.12.7)。源码树还包括此前的 AX3000T 板级工作、TurboACC，以及来自 `llccd/netfilter-full-cone-nat` 和 `fullcone-nat-nftables/nft-fullcone` 的 full-cone NAT 代码。OpenClash 来自 [vernesong/OpenClash](https://github.com/vernesong/OpenClash)，由 [kenzok8/small-package](https://github.com/kenzok8/small-package) feed 提供。各组件保留原始声明与许可证。本仓库的 [`LICENSE`](LICENSE) 仅适用于项目自有材料；OpenWrt 的 [`COPYING`](COPYING) 和组件许可证同样适用。
