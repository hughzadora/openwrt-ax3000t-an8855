# 小米 AX3000T AN8855 的 OpenWrt

[English](README.md) · [编译](#编译) · [镜像](#镜像) · [首次启动](#首次启动) · [升级与恢复](#升级与恢复) · [发布版本](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases)

## 项目

本仓库是小米路由器 AX3000T **AN8855 交换芯片、单 UBI 分区布局**对应的原生 [OpenWrt 25.12.7](https://github.com/openwrt/openwrt/tree/v25.12.7) 源码树。板级标识定义在[设备树](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts)中；UBI 分区从 `0x600000` 开始，长度为 `0x7000000` 字节。仅凭 AN8855 交换芯片型号无法判断闪存布局。

这些镜像不适用于原厂双 UBI 或 OpenWrt U-Boot（`ubootmod`）版本。源码树和构建检查不能证明设备型号已正确识别，也不能证明镜像已通过实机测试。当前最新发布版本是历史版本 [v0.1.1](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases/tag/v0.1.1)，发布时间早于本仓库原生源码树的整合。此处不声称已有更新发布或实机验收。可通过 [GitHub Issues](https://github.com/hughzadora/openwrt-ax3000t-an8855/issues) 报告仓库问题，并附上板级标识、镜像文件名和相关构建或设备证据；请勿提交凭据或私有网络信息。

## 镜像

| 镜像 | 用途 | 边界 |
| --- | --- | --- |
| `*-initramfs-kernel.bin` | 在匹配机型上临时从内存启动 | 镜像规则会在超过 25 MiB 时警告，超过原厂加载器 26 MiB FIT 上限时失败。它不会持久安装固件。 |
| `*-initramfs-factory.ubi` | 由 initramfs 生成的 factory UBI 容器 | 不是普通持久升级镜像。首次安装只能依据针对该闪存布局单独核实过的流程使用。 |
| `*-squashfs-sysupgrade.bin` | 从已安装的匹配单 UBI 系统进行持久升级 | 不适用于其他 AX3000T 布局、强制升级或尚未核实的首次转换。 |

构建产物不等于已发布固件。使用发布版本前，先核对设备名称、manifest 和校验和。

## 内置软件

已提交的 [`ax3000t.config`](ax3000t.config) 是固件配置基线，选择了 Bootstrap LuCI 主题、TurboACC、Tailscale Community 和 UPnP。OpenClash 与 ttyd 作为独立软件包（`m`）编译，不安装进固件。具体构建的实际内容以生成的 manifest 为准；menuconfig 的修改会改变这些选择。

首次启动默认启用安全模式的 UPnP 和 Tailscale 服务。固件中未安装 ttyd；若单独安装，请先检查其访问设置再启用。将路由器接入不可信网络前应检查服务。本项目不会添加开放的配置 Wi-Fi。首次启动还会将 OpenWrt 官方软件包源切换到 USTC 镜像，见 [`97-package-mirror`](package/base-files/files/etc/uci-defaults/97-package-mirror)。

## 编译

在 Linux 普通用户的干净检出目录中编译。安装 [OpenWrt 编译依赖](https://openwrt.org/docs/guide-developer/toolchain/install-buildsystem)，包括 `autoconf`、`automake` 和 `libtool`。Feed 版本固定在 [`feeds.conf.default`](feeds.conf.default) 中。要从已提交的配置开始，请使用全新检出。下面使用 `cp -n`，已有 `.config` 不会被覆盖。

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

在 menuconfig 中保留 target `mediatek/filogic` 和设备 `xiaomi_mi-router-ax3000t-an8855`，保留已配置的 XZ initramfs 和 squashfs 根文件系统。配置使用带 DHCPv6 的 `dnsmasq-full`；不要再同时选择独立的 `dnsmasq` 或 `dnsmasq-dhcpv6`。不要把旧 feed 检出复制进新构建，也不要修改生成的 `build_dir` 文件。

源码树结构和构建命令由 OpenWrt 上游维护。本项目专属入口如下：

| 范围 | 源码 |
| --- | --- |
| 单 UBI 分区与板级标识 | [AN8855 设备树](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts) |
| 镜像类型与 FIT 大小限制 | [Filogic 镜像定义](target/linux/mediatek/image/filogic.mk) |
| DSA 网络和端口设置 | [板级网络脚本](target/linux/mediatek/filogic/base-files/etc/board.d/02_network) |
| NAND sysupgrade 分发 | [平台升级脚本](target/linux/mediatek/filogic/base-files/lib/upgrade/platform.sh) |
| 编译选择和第三方源 | [`ax3000t.config`](ax3000t.config) 与 [`feeds.conf.default`](feeds.conf.default) |
| TurboACC 及相关软件包 | [`package/turboacc`](package/turboacc) |

项目维护边界和仓库检查见 [`AGENTS.md`](AGENTS.md)。

## 首次启动

通过隔离的有线 LAN 连接，并在修改网络设置前确认设备板级标识。默认 LAN 地址沿用 OpenWrt 生成的默认值，通常为 `192.168.1.1`。设置并妥善保管唯一的 root 密码、配置受保护的 Wi-Fi，并检查已启用服务，尤其是 UPnP 和 Tailscale。若单独安装 ttyd，请先检查其访问设置再启用。不要将管理接口暴露到不可信网络。

## 升级与恢复

写入闪存前，确认 `ubus call system board` 能识别设备专属 compatible `xiaomi,mi-router-ax3000t-an8855`；将结果与[设备树](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts)中设备专属的 compatible 值对照，然后独立核实实际分区表。先备份配置，并确认有适用于这款硬件与 bootloader 的可用恢复方式。如果设备身份、布局、镜像类型或恢复路径有任何不确定，立即停止。

仅在匹配的单 UBI 系统上使用 `*-squashfs-sysupgrade.bin`。不要强刷，也不要用 sysupgrade 进行首次转换。Factory UBI 文件是 initramfs 启动容器；原厂 U-Boot 加载上限针对其中的 FIT，不是整个 UBI 容器的总大小。

[v0.1.1 发布版本](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases/tag/v0.1.1)仍可作为历史版本下载，并提供已发布校验和。它的存在不能证明该镜像已通过恢复测试，也不能证明它能修复设备。切换 Git 版本无法恢复闪存。请仅在适用于这款设备和镜像时参考 [OpenWrt sysupgrade 指南](https://openwrt.org/docs/guide-user/installation/generic.sysupgrade)。

## 致谢

本项目基于 [OpenWrt](https://github.com/openwrt/openwrt/tree/v25.12.7)，并包含此前的 AX3000T 板级工作及 [TurboACC 软件包](package/turboacc/)，源码保留了上游作者署名，其中包括来自 `llccd/netfilter-full-cone-nat` 和 `fullcone-nat-nftables/nft-fullcone` 的代码；OpenClash 来自 [vernesong/OpenClash](https://github.com/vernesong/OpenClash)，对应 feed 为 [kenzok8/small-package](https://github.com/kenzok8/small-package)。这些代码保留其原有许可与署名。TurboACC 文件保留了 Lean 和 ImmortalWrt 贡献者的版权声明。本仓库的 [`LICENSE`](LICENSE) 只适用于项目自有内容；OpenWrt 的 [`COPYING`](COPYING) 和各组件许可证同样适用。
