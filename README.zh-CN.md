# OpenWrt AX3000T（AN8855）

面向小米路由器 AX3000T **AN8855 交换机版本**的可复现 OpenWrt **稳定版**固件。
本仓库为上游缺少的 AN8855 板级支持和单 UBI 布局提供下游补丁，并基于固定的
OpenWrt `v25.12.7` 发行版构建。

![CI](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/ci.yml/badge.svg)
![许可证](https://img.shields.io/badge/license-GPL--2.0-blue.svg)
[许可证](#许可证) · [文档门户](docs/README.md) ·
[仓库索引](INDEX.md) · [开发指南](docs/development/guide.md) ·
[English](README.md)

English `README.md` is authoritative; this file is its Simplified Chinese mirror.

## 目录

- [兼容性与安全](#兼容性与安全)
- [关于](#关于)
- [准备构建环境](#准备构建环境)
- [逐步构建](#逐步构建)
- [检查和验证产物](#检查和验证产物)
- [刷写与首次启动](#刷写与首次启动)
- [常见故障](#常见故障)
- [恢复流程](#恢复流程)
- [发布](#发布)
- [限制](#限制)
- [仓库结构](#仓库结构)
- [贡献与验证](#贡献与验证)
- [致谢](#致谢)
- [文档](#文档)
- [许可证](#许可证)

## 兼容性与安全

本固件**仅适用于小米路由器 AX3000T AN8855 硬件版本**。AN8855 目标使用一个
UBI 系统分区；普通 AX3000T 目标使用不同的双分区布局。两种布局的镜像不可互换。
任何写入前都要确认硬件版本和当前分区布局。使用错误镜像或刷写中断可能导致
路由器无法启动。

原厂 U-Boot 对 initramfs FIT 内核镜像的加载上限为 26 MiB，构建会强制检查此
限制。受限的是 `*-initramfs-kernel.bin` / FIT 文件；U-Boot 不会直接加载
factory UBI 容器。

## 关于

本仓库是针对一种 AX3000T 硬件版本的下游构建契约，并非 OpenWrt 分叉。仓库控制
分支为 `main`，构建通道为 `stable`，两者含义不同。`stable` 固定到 OpenWrt
`v25.12.7`，精确源码 SHA 记录在 `patches/VERIFIED_COMMIT`。在上游提供等效目标
之前，AN8855 目标补丁和 DTS 由本仓库维护。

固件包含 LuCI、Tailscale 及其社区 LuCI 应用、TurboACC、ttyd、UPnP 和 MaoFan
主题/仪表盘。首次启动后会广播开放的 `OpenWrt` 配置 Wi-Fi，供你在有线刷机后连接
并进入 LuCI 继续配置。请立即设置 root 密码和 WPA2/WPA3 Wi-Fi 密码。OpenClash 单独编译成 APK，以便
initramfs 控制在 U-Boot 加载限制内。首次启动后，LuCI 显示 OpenWrt `25.12.7`，
而不是 `SNAPSHOT`。软件包选择由
[scripts/generate-config-seed.sh](scripts/generate-config-seed.sh) 负责；首次启动
默认值由 [scripts/inject-firstboot-defaults.sh](scripts/inject-firstboot-defaults.sh)
负责。真实家庭/办公网络拓扑和在线路由器状态属于私有 Homelab 仓库，不在此处保存。

## 准备构建环境

- 使用 Linux x86_64。支持 WSL2；请把仓库和构建树放在 Linux 文件系统中，避免
  放在 `/mnt/c` 等 Windows 挂载目录，以保证权限和 I/O 正常。
- 至少需要 8 GB 内存和 80 GB 可用磁盘；完整构建建议 16 GB 内存和 150 GB 可用
  空间。
- 使用普通非 root 账户，通过 `sudo` 安装系统软件包。
- 仓库治理命令使用 Bun 1.5.0（`bun install --frozen-lockfile`）；固件编译本身使用
  OpenWrt 构建工具链。
- 保持网络连接。准备阶段要获取 OpenWrt feeds 和固定版本的第三方源码；完整
  构建还会下载并编译更多组件。
- 如需代理，可在当前 shell 设置，例如
  `export ALL_PROXY=socks5h://proxy-host:port`。不要把代理凭据提交到仓库。

Debian 或 Ubuntu 可安装 OpenWrt 构建指南及本仓库使用的软件包：

```sh
sudo apt update
sudo apt install -y build-essential clang flex bison g++ gawk gcc-multilib \
  g++-multilib gettext git libncurses-dev libssl-dev python3 \
  python3-setuptools curl rsync swig unzip zlib1g-dev file wget ccache
```

Arch Linux 软件包列表见[开发指南](docs/development/guide.md)。其他发行版请使用
对应的软件包。构建入口还需要 `patch`、`make`、`gcc`、`curl`、`git`、常用 shell
工具，以及系统提供时的 `nproc`。

## 逐步构建

克隆仓库并进入目录：

```sh
git clone https://github.com/HughZadora/openwrt-ax3000t-an8855.git
cd openwrt-ax3000t-an8855
```

确认磁盘空间充足，并确认目标输出路径不包含以前构建的产物。默认源码和输出路径
分别是 `build/upstream-stable`、`build/out-stable`；所有生成状态均被 Git 忽略。
开始新构建时，请使用全新克隆，或通过 `--source-dir` 和 `--output-dir` 提供以前
未用过的**绝对路径**（编译前脚本会切换到源码目录）。删除旧输出目录前，先检查
并备份需要保留的内容。

先运行准备阶段。它会解析固定源码、应用 AN8855 补丁和 DTS、获取并安装 feeds、
准备 TurboACC、生成目标配置。此步骤可能需要较长时间并依赖网络，但不会编译固件：

```sh
./scripts/build-firmware --channel stable --prepare-only
```

成功时，输出以 `prepare-only: contract validated (resolve+prepare+defconfig),
no compilation` 结束，并显示上游 SHA 和仓库 SHA。若准备失败，保留终端输出，先
检查最早失败的命令再重试。仅通过准备检查不能作为刷写依据。

然后编译固件和独立的 OpenClash APK：

```sh
./scripts/build-firmware --channel stable
```

首次完整构建可能耗时数小时。脚本会编译、检查 initramfs 大小和必要镜像文件，
然后把产物与清单写入 `build/out-stable/`。成功后构建日志位于
`build/out-stable/build.log`；构建失败时日志可能留在输出目录旁边，文件名为
`build/out-stable-build.log`。

## 检查和验证产物

`build/out-stable/` 中预期包含：

- `stable-*-initramfs-factory.ubi` — AN8855 单 UBI 转换流程使用的临时 RAM 启动镜像；
- `stable-*-squashfs-sysupgrade.bin` — 持久化固件镜像；
- `stable-luci-app-openclash*.apk` — 单独构建的 OpenClash 软件包；
- `SHA256SUMS.txt` — 在干净输出目录中对上述三个产物计算的校验和；
- `build-manifest.json` — 构建通道、上游标签和 SHA、feed SHA、仓库 SHA、构建时间
  与产物名称；
- `build.log` — 成功构建日志。

检查文件是否存在，并在输出目录中验证清单里的校验和：

```sh
(
  cd build/out-stable || exit 1
  ls -lh stable-*-initramfs-factory.ubi \
    stable-*-squashfs-sysupgrade.bin stable-luci-app-openclash*.apk \
    SHA256SUMS.txt build-manifest.json
  sha256sum -c SHA256SUMS.txt
)
```

每一项都应显示 `OK`。构建脚本先生成校验和文件，再写构建清单并移动最终日志。
因此，为了获得明确的验证结果，应使用全新输出目录；不要复用含旧文件或旧校验表
的目录。校验失败时应停止并改用新的空目录重新构建，不要跳过校验。

阅读 `build-manifest.json`，确认 `channel` 为 `stable`，上游 SHA 符合预期固定版本，
仓库 SHA 是你准备构建的提交。GitHub Release 会单独生成校验和文件，覆盖暂存的
Release 资产，其中包括 Release 清单。

## 刷写与首次启动

刷写前请通过有线以太网连接，并确认准确设备和当前布局。如果 OpenWrt 可以启动，
检查板型和分区信息：

```sh
ubus call system board
cat /proc/mtd
```

本项目要求 `ubus` 输出中的板型标识为 `xiaomi,mi-router-ax3000t-an8855`。
`/proc/mtd` 中的系统分区名称应为 `ubi`，大小应为十六进制 `07000000`（112 MiB）。
项目 DTS 定义的起始偏移是十六进制 `00600000`；`/proc/mtd` 不显示偏移，因此
不能靠这条命令确认偏移。原厂双分区设备通常会分别显示 `ubi` 和 `ubi_kernel`。
如果板型名、分区名或大小不符或缺失，就停止操作：这不能确认是适用于本项目镜像的
目标设备。先备份可恢复的配置并记录镜像文件名、SHA-256。遵循针对该设备和当前
固件验证过的 initramfs 转换说明。不要从无关 AX3000T 指南复制通用强制 `mtd` 命令。
路由器确认启动到 AN8855 单 UBI initramfs 后，再按项目验证过的升级流程使用匹配的
AN8855 sysupgrade 镜像。

`sysupgrade -n` 会丢弃原配置。使用前应确认能够重新配置设备，并准备好恢复路径。
不要在原厂双分区目标与本单 UBI 目标之间直接交叉刷写。

首次启动后，请在路由器所在可信环境连接开放的 `OpenWrt` Wi-Fi，然后访问
`http://192.168.31.1`，进入 LuCI 设置强 root 密码和 WPA2/WPA3 无线凭据。
该配置网络没有 Wi-Fi 密码，附近人员也可能先连接；请在可信地点通过有线刷机，
并立即完成安全设置。首次启动默认关闭 ttyd 和 UPnP。OpenClash 是可选组件，需要
从 APK 单独安装。恢复或升级后，检查 LAN 访问、WAN/链路状态、板型和固件版本；
再重启一次，确认系统与配置能够持久保存。

## 常见故障

| 现象 | 检查项 | 安全处理 |
| --- | --- | --- |
| `--prepare-only` 无法获取源码或 feed | 网络、DNS、代理和输出中第一个失败的 URL | 恢复网络或设置 `ALL_PROXY` 后重跑准备阶段；不要为绕过临时下载问题而更改源码锁定值。 |
| 补丁 dry-run 失败或目标缺失 | 上游 SHA 和补丁错误上下文 | 停止操作。需要调查固定基线/补丁契约；不要强制应用补丁。 |
| `feeds update` 或 TurboACC 准备失败 | 第一个网络或脚本错误、剩余磁盘空间 | 先解决报告的依赖或网络问题，再重跑准备阶段。保留错误输出用于诊断。 |
| `make` 报缺少主机工具或内存/磁盘不足 | 可用内存、swap、磁盘空间和第一条编译错误 | 安装缺少的软件包，或用 `--jobs N` 降低并行数；释放空间后再重试。 |
| initramfs 大小门禁失败 | `*-initramfs-kernel.bin` 大小及已选软件包 | 在受控构建配置中减少可选软件包后重建。刷写候选镜像不要使用 `STRICT=0`。 |
| 缺少预期镜像或 OpenClash APK | 构建日志和选择的目标/配置 | 停止并检查最早的构建错误。切勿拿其他 AX3000T 分区布局的镜像替代。 |
| `sha256sum -c` 失败 | 输出目录是否留有旧构建文件 | 保留目录用于诊断，并改用新的空输出路径重新构建。 |
| 刷写后进入恢复模式或无法访问 | 镜像目标、当前布局、电源和有线连接 | 停止重复写入；按下方恢复章节确认设备状态。 |

更多构建诊断见[开发指南](docs/development/guide.md)。不要公开包含凭据、SSID、
MAC 地址、私有 IP 规划、Tailscale 身份或本地用户名路径的日志。

## 恢复流程

根据设备的实际状态选择对应处理。如果硬件版本或分区布局未知，先停止写入并查明：

| 设备状态 | 处理方式 |
| --- | --- |
| 原厂固件、双分区布局 | 不要直接运行本项目的 sysupgrade 镜像。仅使用针对这台 AN8855 设备及当前原厂恢复状态验证过的 initramfs 转换流程。如果无法取得该流程或无法验证镜像，请停止并使用厂商恢复路径。 |
| 已确认启动于 AN8855 单 UBI OpenWrt | 备份配置并保留已知可用的恢复途径。使用匹配的 AN8855 sysupgrade 镜像及项目升级流程；`-n` 表示配置会被清除。 |
| 已确认启动于 AN8855 initramfs | 核对板型和镜像来源后，使用匹配的持久化 sysupgrade 镜像。任何一项无法确认时都不要写入。 |
| 路由器无法正常启动 | 停止重复刷写。使用适用于准确硬件和当前状态的厂商/原厂恢复流程，或寻求硬件专用恢复支持。本仓库未定义通用按键时序或强制分区写入方法。 |

每次尝试恢复前，先断开其他网络连接，使用已知正常的电源和有线以太网，并记录
指示灯及当前启动/恢复画面，不要改写分区。确认准确型号、镜像文件名，并根据构建
或 Release 校验表核对 SHA-256。如果有适用于该硬件且已确认的厂商恢复流程，就
严格按该流程操作；如果没有，先取得硬件专用说明再写入。OpenWrt 启动后，检查
LAN 访问、WAN/链路状态、板型和固件版本；再重启一次，确认系统与配置能够持久
保存。首次启动后连接开放的 `OpenWrt` 配置网络，并立即设置 root 密码及加密 Wi-Fi；
ttyd 和 UPnP 默认关闭。

恢复原则和布局事实维护在 [router-state.md](docs/reference/router-state.md)。构建
成功或发布了 GitHub Release，都不能证明设备已通过实机刷写或恢复验收。

## 发布

固件在本地编译；GitHub Actions 只运行仓库门禁，不编译固件。验证构建结果后，先
预览有明确版本号的 SemVer Release，再发布：

```sh
./scripts/publish-release --tag v1.2.3 --dry-run
./scripts/publish-release --tag v1.2.3
```

发布脚本拒绝已存在的标签/Release，并以构建清单记录的仓库提交作为 Release 目标。
Release 还包含 `manifest-stable.json`，与三个构建产物一起校验。将下载的资产放在
一个全新目录中，然后运行：

```sh
(
  cd /path/to/downloaded-release-assets || exit 1
  sha256sum -c SHA256SUMS.txt
)
```

四项都应显示 `OK`。Release 只证明产物已构建并发布，不代表路由器通过实机验收。

## 限制

- 仅支持 OpenWrt 稳定版 `v25.12.7` 构建通道。
- 首次启动会广播开放的 `OpenWrt` 配置 AP，方便有线刷机后立即无线连接。请尽快
  设置 root 和 Wi-Fi 凭据；ttyd 与 UPnP 保持关闭。
- 固定的 TurboACC 准备脚本会克隆其载荷仓库的默认分支；此构建契约没有完全
  固定该嵌套载荷。
- 固定的 TurboACC 准备脚本会克隆其载荷仓库的默认分支；此构建契约没有完全
  固定该嵌套载荷。
- 仓库门禁和 `--prepare-only` 不能证明完整固件编译成功，也不能证明实机刷写/恢复
  已通过验收。
- 真实网络拓扑和在线路由器状态属于私有 Homelab 真相来源，不属于此公开仓库。

## 仓库结构

完整路径职责见 [INDEX.md](INDEX.md)。

| 路径 | 用途 |
| --- | --- |
| `scripts/build-firmware` | 唯一受支持的构建入口 |
| `scripts/publish-release` | 不可变 GitHub Release 发布脚本 |
| `scripts/generate-config-seed.sh` | 构建期软件包与目标配置 |
| `scripts/inject-firstboot-defaults.sh` | 首次启动设备默认值 |
| `scripts/check-image-size.sh` | 26 MiB initramfs FIT 门禁 |
| `patches/` | AN8855 下游增量与所有权台账 |
| `docs/` | 开发、操作与硬件参考文档 |
| `build/` | 被忽略的本地源码、构建与输出状态 |

## 贡献与验证

安装仓库治理工具并运行原生验证门禁：

```sh
bun install --frozen-lockfile
./scripts/repository-check
```

门禁检查必需文件、脚本语法、固定 SHA 的 Actions、生成产物、格式和相对 Markdown
链接。提交遵循 Conventional Commits，正文必须包含非空的 `Why:` 与 `How:`。在
每个克隆中启用原生提交钩子：

```sh
git config core.hooksPath .githooks
```

PR 正文必须包含 `## Summary` 和 `## Validation`。托管检查验证 PR 提交，不会编译
固件。贡献详情见[开发指南](docs/development/guide.md)。

## 致谢

本固件基于 [OpenWrt](https://github.com/openwrt/openwrt)、
[kenzok8/small-package](https://github.com/kenzok8/small-package)、
[mufeng05/turboacc](https://github.com/mufeng05/turboacc)、
[huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan)、
[tokisaki-galaxy/luci-app-tailscale-community](https://github.com/tokisaki-galaxy/luci-app-tailscale-community)
和 [vernesong/OpenClash](https://github.com/vernesong/OpenClash)。

## 文档

- [文档门户](docs/README.md)
- [仓库索引](INDEX.md)
- [开发指南](docs/development/guide.md)
- [路由器操作配置](docs/operations/home-router.md)
- [路由器固件与恢复参考](docs/reference/router-state.md)
- [交付指标与重建证据](docs/reference/delivery-metrics.md)
- [补丁所有权台账](patches/README.md)
- [构建/发布脚本](scripts/README.md)

## 许可证

GPL-2.0，与 OpenWrt 保持一致。
