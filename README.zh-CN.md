# 小米 AX3000T AN8855 的 OpenWrt 固件

[英文原文](README.md) · [编译](#编译) · [恢复](#恢复) · [发布记录](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases)

## 项目

本仓库是 OpenWrt 25.12.7 完整源码树，**仅适用于 AN8855 单 UBI 版本**。
[设备树](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts)在 `0x600000` 设置 112 MiB 分区。
交换机型号不能证明分区布局。普通双 UBI 和 `ubootmod` 镜像均不兼容。
当前源码树是候选版本，未发布，未经实机验证。

## 编译

在 Linux 干净检出目录以普通用户操作。安装 [OpenWrt 构建依赖](https://openwrt.org/docs/guide-developer/toolchain/install-buildsystem)，包括 autoconf、automake 和 libtool。
[固定 feeds](feeds.conf.default) 与 [menuconfig 种子](ax3000t.config) 取代旧准备脚本。
`cp -n` 会保留已有配置，要复现种子请使用全新检出目录。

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

保留 `mediatek/filogic` → `xiaomi_mi-router-ax3000t-an8855`、XZ initramfs、squashfs 和支持 DHCPv6 的 `dnsmasq-full`。
不要同时选择 `dnsmasq` 或 `dnsmasq-dhcpv6`。使用干净的 feeds，未跟踪的 shadow `005` 补丁会强制链接 `-lintl` 并导致失败。不要修改 `build_dir`。
种子选用 Bootstrap、[TurboACC](package/turboacc/)、Tailscale 和 UPnP。OpenClash 与 ttyd 单独编为 APK（`m`），不内置。以 manifest 为准。
首次启动请在隔离有线 LAN 访问 `192.168.1.1`，设置 root 密码，检查已启用的 UPnP 并配置加密 Wi-Fi。不会注入开放配置热点。

## 恢复

写入前用 `ubus call system board` 确认 `xiaomi,mi-router-ax3000t-an8855`，另行核实分区表。备份配置并保留可用恢复途径。
仅匹配的单 UBI 系统可使用 `*-squashfs-sysupgrade.bin`，不可强刷或用于首次转换。
`*-initramfs-factory.ubi` 是临时启动容器，不是持久化升级镜像。
[镜像规则](target/linux/mediatek/image/filogic.mk)对 `*-initramfs-kernel.bin` 执行原厂加载限制，超过 25 MiB 警告，超过 26 MiB 失败。
布局或恢复途径不确定时停止操作。[v0.1.1 恢复点](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases/tag/v0.1.1)保留旧版固件与校验和。切换 Git 版本无法恢复闪存。

## 致谢

基于 [OpenWrt](https://github.com/openwrt/openwrt/tree/v25.12.7)、原 AX3000T 板级补丁、Lean 的 TurboACC、`llccd/netfilter-full-cone-nat`、`fullcone-nat-nftables/nft-fullcone`、[OpenClash](https://github.com/vernesong/OpenClash) 和 [small-package](https://github.com/kenzok8/small-package)。
维护边界与检查见 [AGENTS.md](AGENTS.md)。项目内容适用 [LICENSE](LICENSE)，上游 [COPYING](COPYING) 与组件许可继续有效。
