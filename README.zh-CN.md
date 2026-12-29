# 小米路由器 AX3000T（AN8855）

适用于搭载 AN8855 交换芯片、采用**单 UBI 分区**的 AX3000T 版本的 OpenWrt 25.12.7 源码树与固件。只支持该版本。

[![最新发布](https://img.shields.io/github/v/release/hughzadora/openwrt-ax3000t-an8855?label=firmware)](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases)
[![仓库检查](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/checks.yml)
[![OpenWrt 25.12.7](https://img.shields.io/badge/OpenWrt-25.12.7-00a2e8)](https://github.com/openwrt/openwrt/tree/v25.12.7)

[下载](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases) · [编译](#编译) · [刷机与首次启动](#刷机与首次启动) · [运行与维护](#运行与维护) · [恢复](#恢复) · [发布验证](#发布验证) · [English](README.md)

> [!CAUTION]
> **AN8855 交换芯片型号不能证明闪存布局。** 这些镜像只适用于采用单 UBI 分区的 AX3000T，不可用于原厂双 UBI 或 `ubootmod` 版本。写入闪存前必须确认板级身份与分区表。

## 内容

- [产品边界](#产品边界)
- [下载](#下载)
- [编译](#编译)
- [刷机与首次启动](#刷机与首次启动)
- [运行与维护](#运行与维护)
- [恢复](#恢复)
- [发布验证](#发布验证)
- [源码导航](#源码导航)
- [致谢与许可](#致谢与许可)

## 产品边界

本仓库保留上游 OpenWrt 构建源码树完整（`openwrt/openwrt` 标签 `v25.12.7`，分支 `openwrt-25.12`，提交 `9b2171e9c`）。项目自有固件输入包括 `ax3000t.config`、`feeds.conf.default`、板级设备树、Filogic 镜像定义、板级网络脚本、NAND 升级分发、TurboACC 软件包、全锥 NAT 软件包补丁、`target/linux/generic/` 下的内核支持、`package/base-files/files/etc/uci-defaults/` 下的首次启动默认值，以及本门户。其余为上游代码，未经说明理由不得编辑（详见 [`AGENTS.md`](AGENTS.md)）。

## 下载

从 [GitHub Releases](https://github.com/hughzadora/openwrt-ax3000t-an8855/releases) 下载。核对设备名称与版本，并在使用前验证 `SHA256SUMS.txt`。

| 产物 | 用途 | 适用场景 |
| --- | --- | --- |
| `…-initramfs-kernel.bin` | 临时从内存启动 | 在匹配设备上测试，不安装固件 |
| `…-initramfs-factory.ubi` | 封装 initramfs 的 UBI 容器 | 仅按已单独核实、适用于该分区布局的首次安装流程使用 |
| `…-squashfs-sysupgrade.bin` | 持久化系统升级 | 升级已安装的匹配单 UBI 系统 |
| `…-packages-apk.zip` | 单独编译的 APK 文件 | OpenWrt 25.12 可选软件包；压缩包内容为 `.apk`，不是 `.ipk` |
| `…-manifest` | 镜像中内置的软件包清单 | 验证某发布实际选用了哪些软件包 |

initramfs FIT 超过 25 MiB 时会警告，超过 26 MiB 时构建失败。factory UBI 容器整体更大；加载器限制针对其中的 FIT。

OpenWrt 25.12 软件包使用 APK 格式。不要将 `.apk` 文件重命名为 `.ipk`。

固件版本字符串遵循语义化版本 2.0.0，并从单一来源（`package/base-files/Makefile` 的 `PROJECT_VERSION`）渲染一次，写入原生系统信息 / banner / 启动日志。它不会在发布说明、banner 或启动日志中分别维护版本号。

## 编译

以非 root 用户在干净的 Linux 检出目录中构建。安装 [OpenWrt 编译依赖](https://openwrt.org/docs/guide-developer/toolchain/install-buildsystem)，包括 `autoconf`、`automake` 和 `libtool`。Feed 版本固定在 [`feeds.conf.default`](feeds.conf.default)。

```sh
./scripts/feeds update -a
./scripts/feeds install -a
cp -n ax3000t.config .config
make defconfig
make menuconfig
make -j"$(nproc)"
```

保留 target `mediatek/filogic`、设备 `xiaomi_mi-router-ax3000t-an8855`（AX3000T AN8855 单 UBI）、XZ initramfs 和 squashfs 根文件系统。保留带 DHCPv6 的 `dnsmasq-full`，不要同时选择 `dnsmasq` 或 `dnsmasq-dhcpv6`。使用固定且干净的 feeds，不要修改生成的 `build_dir` 文件。

```sh
cd bin/targets/mediatek/filogic
sha256sum -c sha256sums
```

镜像生成在 `bin/targets/mediatek/filogic/`。主机构建时间随 CPU 数量和内存而变化；使用动态并行度（`make -j"$(nproc)"`），若主机同时运行其他编译或内存压力升高，则手动降低线程数。不要将 `-j2` 固定为默认值。

## 刷机与首次启动

写入闪存前：

1. 将 `ubus call system board` 的结果与 [AN8855 设备树](target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts)中的设备专属 compatible 对照。
2. 独立核实实际分区表并备份配置。
3. 确认有适用于该硬件和 bootloader 的已知恢复方式。

**首次安装刷机未针对该硬件版本验证。** 本仓库提供镜像，但未确认针对单 UBI AX3000T 的 UART、TFTP、WebUI 或 `dd`/`ubiformet` 首次安装流程。不要从镜像名称或类似型号推导刷机命令。只有在拥有该精确板级的独立验证恢复路由后才写入闪存。

仅可从匹配的已安装单 UBI 系统升级 `…-squashfs-sysupgrade.bin`，且应在首次启动后使用。不要强刷，也不要用 sysupgrade 进行首次转换。若设备身份、分区布局、镜像类型或恢复方式有任何不确定，请停止操作。切换 Git 版本无法恢复闪存。一般行为见 [OpenWrt sysupgrade 指南](https://openwrt.org/docs/guide-user/installation/generic.sysupgrade)，设备与镜像仍须单独匹配。

首次启动默认值仅在新网络标记存在时安装一次；它们设置软件包 feed 镜像并在 LAN 上启用 ttyd。它们不设置 Wi-Fi 凭据、SSID、PPPoE 凭据、Tailscale 身份、私有主机名或本地用户路径——本仓库不存储这些内容。在将管理服务暴露到可信局域网之外之前，完成首次启动设置。

## 运行与维护

首次启动后，通过 LuCI HTTPS 访问 `br-lan` 分配的 LAN 地址，或以 `root` 通过 SSH 登录。

### Sysupgrade

对已安装的匹配单 UBI 系统升级，可通过 LuCI（系统 → 备份 / 刷写固件）或 SSH 上的 `sysupgrade` 刷写 `…-squashfs-sysupgrade.bin`。仅当升级保留 rootfs 覆盖层时，`/etc/config` 下的配置才会保留；刷写前先备份配置。

若要重置为默认值且不保留配置，使用 `sysupgrade -n`。

### 备份与恢复

在 sysupgrade 前备份 `/etc/config` 及任何自定义文件。新镜像启动后将其复制回来，并重启受影响的服务。镜像中不包含自动备份工具；请自行保存备份。

### 软件包更新

OpenWrt 25.12 使用 APK 软件包。从固定的 feed 安装可选软件包（OpenClash、ttyd 及相关 APK 单独编译为 `…-packages-apk.zip`）。不要将 `.apk` 重命名为 `.ipk`。发布后单独重建或升级软件包会使安装的系统偏离精确合并源码构建；任何软件包变更后重新验证 manifest。

## 恢复

**恢复未针对该硬件版本验证。** 本仓库不提供针对单 UBI AX3000T 的 UART、TFTP、WebUI 恢复或串口控制台流程，也不声称具备此类流程。

若设备无法启动：
- 在新镜像确认前，保留先前可用的系统状态。
- 在任何写入前，确认板级身份（`ubus call system board`）和分区表。
- 仅使用你已针对该精确硬件和 bootloader 独立验证的恢复路由。

Git 检出无法恢复闪存。未经该板级修订的验证流程，不要尝试 `dd`、`ubiformet`、TFTP 或 UART 刷写。

## 发布验证

发布产物由 Owner 从精确合并源码提交构建并验证，不由 GitHub Actions 重新构建。发布前：

1. 记录精确的源码提交、配置文件和 feed 修订版本。
2. 验证设备树、镜像元数据、FIT 大小、manifest 和 SHA-256 校验和是否与该构建一致。
3. 将镜像、manifest 和 `SHA256SUMS.txt` 发布到匹配的 `v*` GitHub Release。
4. 重新下载每个附加资产，并将其 SHA-256 与 `SHA256SUMS.txt` 对比。

构建产出和不可变的 GitHub Release 不等同于实机设备接受。请单独记录实机证据。永远不要发布凭据、私有网络细节或本地配置。

## 源码导航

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

本仓库不存储个人机器数据、凭据或真实网络配置。发布产物是生成输出，不属于源码树。
