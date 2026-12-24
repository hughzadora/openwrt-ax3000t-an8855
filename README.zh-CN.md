# OpenWrt AX3000T（AN8855）

面向小米路由器 AX3000T **AN8855 交换机版本**的可复现 OpenWrt **稳定发行版**
固件。它生成采用原厂 U-Boot 的单 UBI 镜像，内置 Tailscale、TurboACC、ttyd
终端、UPnP、Tailscale 社区 LuCI 应用，并将 MaoFan 主题/仪表盘设为默认 LuCI
主题；OpenClash 作为独立 `.apk` 包发布，以保持在 26 MiB initramfs FIT 限制
之内。

![CI](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/license-GPL--2.0-blue.svg)
[许可证](#许可证) · [文档门户](docs/README.md) ·
[仓库索引](INDEX.md) · [开发指南](docs/development/guide.md) ·
[English](README.md)

English `README.md` is the authoritative version; this file is its Simplified
Chinese mirror.

## 目录

- [兼容性警告](#兼容性警告)
- [关于](#关于)
- [环境要求](#环境要求)
- [安装与首次构建](#安装与首次构建)
- [功能与上游来源](#功能与上游来源)
- [构建产物与刷写](#构建产物与刷写)
- [配置约定](#配置约定)
- [常用命令](#常用命令)
- [发布](#发布)
- [仓库结构](#仓库结构)
- [贡献与验证](#贡献与验证)
- [限制](#限制)
- [致谢](#致谢)
- [文档](#文档)
- [许可证](#许可证)

## 兼容性警告

本固件**仅适用于 AX3000T AN8855 硬件版本**。请勿将其刷入其他 AX3000T 版本：
AN8855 目标使用单 UBI 分区布局，而原厂目标使用双分区。刷错布局可能导致设备
进入恢复模式或永久损坏路由器。操作前请核对具体硬件并准备好恢复路径。布局与
升级规则见 [router-state.md](docs/reference/router-state.md)。

## 关于

本仓库用于为一种特定硬件版本生成可复现的 OpenWrt 稳定固件：搭载 AN8855
交换机的小米路由器 AX3000T。它作为下游构建契约维护，而不是 OpenWrt 的分叉：
上游稳定发行版始终是基线，仅 AN8855 单 UBI 板级支持作为本地增量保留（见
[patches/README.md](patches/README.md)）。真实家庭/办公网络拓扑和在线路由器
状态属于私有 Homelab 仓库，不在此处保存。

## 环境要求

- Linux x86_64 或 WSL2
- 至少 8 GB 内存和 80 GB 可用磁盘空间
- Bash、Git、curl、Python 3.8+（仓库验证检查），以及可用的 OpenWrt 构建环境
  （见[开发指南](docs/development/guide.md)）
- 准备阶段需联网访问上游 feed、MaoFan feed 和 TurboACC 安装脚本
- 国内下载可选代理：`export ALL_PROXY=socks5h://host:port`

## 安装与首次构建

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

`--prepare-only` 的预期结果为：`[build-firmware:stable] prepare-only:
contract validated (resolve+prepare+defconfig), no compilation`，并显示解析出的
上游 SHA 与仓库 SHA。不会生成固件镜像。

上游源码和构建树位于被忽略的 `build/` 状态目录。首次完整构建可能耗时数小时，
并需要大量磁盘空间。

## 功能与上游来源

本仓库只有一个控制分支（`main`），选择一个上游源码通道：OpenWrt 稳定发行版
`v25.12.7`，固定到 [patches/VERIFIED_COMMIT](patches/VERIFIED_COMMIT) 中的
peeled 提交。上游提供了 AN8855 交换机驱动，但没有单 UBI 板级目标，因此
[patches/stable/0001-add-an8855-target.patch](patches/stable/0001-add-an8855-target.patch)
和共享 DTS 作为下游增量保留（见[补丁台账](patches/README.md)）。原有的主线
snapshot 通道已退役。

| 能力 | 实现 | 权威来源 |
| --- | --- | --- |
| AN8855 单 UBI 目标 | `patches/stable/` + `patches/common/` | [patches/README.md](patches/README.md) |
| TurboACC LuCI 应用 | 准备阶段运行固定版本的 `add_turboacc.sh`；flow offloading、BBR 拥塞控制与 fullcone NAT | [scripts/build-firmware](scripts/build-firmware) |
| Tailscale 与 Tailscale 社区 LuCI 应用 | `tailscale` + `tokisaki-galaxy/luci-app-tailscale-community` | [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh) |
| ttyd 终端与 UPnP IGD | `ttyd` / `luci-app-ttyd`、`miniupnpd-nftables` / `luci-app-upnp`；仅 LAN 可用并保留 UPnP `secure_mode` | [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh), [scripts/inject-firstboot-defaults.sh](scripts/inject-firstboot-defaults.sh) |
| MaoFan 默认主题/仪表盘 | `huladabang/luci-theme-maofan` feed；`luci-theme-maofan`、`luci-app-maofan`、`maofan-data`、`maofan-stun`；首次启动通过 UCI 启用 MaoFan | [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh), [scripts/inject-firstboot-defaults.sh](scripts/inject-firstboot-defaults.sh) |
| USTC 稳定版 APK 镜像 | `CONFIG_VERSION_REPO="https://mirrors.ustc.edu.cn/openwrt/releases/25.12.7"`，启用 `CONFIG_IMAGEOPT` 与 `CONFIG_VERSIONOPT` | [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh) |
| OpenClash | 由 `kenzok8/small-package` 可选构建为独立 `stable-luci-app-openclash*.apk`，不烧录进镜像 | [scripts/build-firmware](scripts/build-firmware) |

`stable` 构建在 LuCI / `/etc/openwrt_release` 中报告 `OpenWrt 25.12.7`，而不是
`SNAPSHOT`。启用或使用 ttyd 终端前，请先通过可信有线 LAN 设置 root 密码。
```mermaid
flowchart LR
    A[稳定版源码与固定 feed] --> B[准备与配置]
    B --> C[编译固件和 OpenClash APK]
    C --> D[校验镜像与校验和]
    D --> E[发布不可变 GitHub Release]
```


## 构建产物与刷写

固件镜像、OpenClash 软件包、校验和与构建清单输出到 `build/out-stable/`：

- `stable-*-initramfs-factory.ubi` — 临时 RAM 启动镜像；
- `stable-*-squashfs-sysupgrade.bin` — 持久 sysupgrade 镜像；
- `stable-luci-app-openclash*.apk` — 可选 OpenClash 软件包；
- `SHA256SUMS.txt`；
- `build-manifest.json` — 通道、上游 tag/分支、精确上游 SHA、上游 feed SHA、
  仓库 SHA 与时间戳。

推荐顺序为先刷 initramfs，再刷持久 sysupgrade：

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

首次启动后，在将路由器接入不可信网络之前设置 root 密码并配置 Wi-Fi 加密。
切勿在开放 Wi-Fi 或 WAN 上暴露 ttyd 或 UPnP。OpenClash 需单独安装：

```sh
scp build/out-stable/stable-luci-app-openclash*.apk root@192.168.31.1:/tmp/
ssh root@192.168.31.1 'apk add /tmp/stable-luci-app-openclash*.apk luci-compat'
```

`sysupgrade -n` 会丢弃原有配置；使用前请确认目标镜像和恢复路径。

## 配置约定

配置由规范脚本生成，不在文档中重复维护为第二份真相来源：

| 设置 | 权威文件 | 范围与默认值 | 重载/恢复 |
| --- | --- | --- | --- |
| 目标、压缩方式、包选择、USTC 稳定版 APK 镜像 | [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh) | 构建期 `.config.seed`；XZ initramfs、TurboACC、`luci-app-tailscale-community`、`ttyd`/`luci-app-ttyd`、`miniupnpd-nftables`/`luci-app-upnp`、MaoFan 软件包、`CONFIG_VERSION_REPO="https://mirrors.ustc.edu.cn/openwrt/releases/25.12.7"`；由 `make defconfig` 应用 | 重新运行 `./scripts/build-firmware --channel stable --prepare-only`；本地实验可在 `build/upstream-stable` 中执行 `make menuconfig` |
| 首次启动 LAN IP、禁用 Wi-Fi、MaoFan 默认主题、ttyd 与 UPnP | [scripts/inject-firstboot-defaults.sh](scripts/inject-firstboot-defaults.sh) | 注入 `package/base-files/files/etc/uci-defaults/99-router-home-custom`；LAN `192.168.31.1`/24，Wi-Fi 射频在配置安全凭据前保持禁用，`luci.main.mediaurlbase='/luci-static/maofan'`，ttyd 在 `@lan` 端口 7681 启用，UPnP 在 `lan` 启用并保留 `secure_mode=1` | 首次启动时运行一次；可在设备上修改 UCI，或编辑 seed 脚本后重新构建 |
| 上游稳定基线 | [patches/VERIFIED_COMMIT](patches/VERIFIED_COMMIT) | `scripts/build-firmware` 读取的 `v25.12.7` 精确 peeled 提交；`--upstream-sha` 只能重述该锁定值或发行标签，不能是任意提交 | 在补丁 dry-run 与通道构建成功后，通过评审提交推进锁定值 |

seed 启用 `CONFIG_IMAGEOPT` 和 `CONFIG_VERSIONOPT`，使 `VERSION_REPO` 写入
`/etc/apk/repositories.d/distfeeds.list`。OpenWrt 25.12 使用 `.apk` 软件包，
而不是 `.ipk`/`opkg`。

严禁在这些构建输入中写入真实 SSID、密码、PPPoE 凭据、Tailscale 身份或私有
网络清单。通用运行时配置模式见 [home-router.md](docs/operations/home-router.md)。

## 常用命令

| 任务 | 命令 |
| --- | --- |
| 验证仓库 | `./scripts/repository-check` |
| 验证已提交的重建结构 | `node scripts/rebuild-gate.mjs` |
| 检查格式与链接 | `./scripts/check-format && ./scripts/check-links` |
| 启用原生提交钩子 | `git config core.hooksPath .githooks` |
| 验证稳定契约（不编译） | `./scripts/build-firmware --channel stable --prepare-only` |
| 完整构建 | `./scripts/build-firmware --channel stable` |
| 配置软件包 | `cd build/upstream-stable && make menuconfig` |
| 编译 OpenClash | `cd build/upstream-stable && make package/feeds/small_package/luci-app-openclash/compile V=s` |
| 检查 initramfs 大小 | `STRICT=1 scripts/check-image-size.sh build/upstream-stable/bin/targets/mediatek/filogic` |
| 发布版本 | `./scripts/publish-release --tag v0.1.0 --dry-run` 然后 `./scripts/publish-release --tag v0.1.0` |

## 发布

固件在本地使用 `scripts/build-firmware` 构建，并通过 `scripts/publish-release`
发布。自动 GitHub Actions 固件构建已退役：托管 CI 只运行轻量仓库门禁、提交
策略和 PR 正文契约。

```sh
./scripts/build-firmware --channel stable
./scripts/publish-release --tag v0.1.0 --dry-run
./scripts/publish-release --tag v0.1.0
```

发布标签遵循 SemVer 2.0.0，格式为 `vMAJOR.MINOR.PATCH`，可带 `-PRERELEASE`
和 `+BUILD` 后缀；必须显式提供 `--tag`，以便审慎选择版本。
`scripts/publish-release` 会暂存稳定版镜像、OpenClash 软件包和构建清单，生成
`SHA256SUMS.txt`，并创建一个指向构建清单中仓库提交的不可变 GitHub Release。
带预发布标签的版本会作为 GitHub prerelease 发布。脚本拒绝已存在的标签或
Release；`--dry-run` 仅验证输入而不发布。

发布只证明**构建产物**，绝不证明已完成实机刷写验收。只刷入已通过 Release
说明中人工验收清单的固件。

## 仓库结构

完整的选择性仓库路径与职责地图（含验证/发布入口）见 [INDEX.md](INDEX.md)。

```text
INDEX.md                         Repository index (path ownership map)
README.md                        Product entry point
README.zh-CN.md                  Simplified Chinese README mirror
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

## 贡献与验证

提交前请在本地运行项目原生仓库验证：

```sh
./scripts/repository-check
```

它会检查必需文件、Shell/Python 语法、可执行位、SHA 固定的外部 Actions、是否
跟踪构建产物、格式（`scripts/check-format`）和相对 Markdown 链接
（`scripts/check-links`）。

提交遵循 Conventional Commits，正文必须包含非空的 `Why:` 与 `How:` 段落，
由固定版本的 `@rill/standard` 强制。请先安装仓库治理依赖（与固件工具链分离），
然后在每个克隆中启用原生钩子：

```sh
npm ci
git config core.hooksPath .githooks
```

托管 CI 的 `Commit policy` 作业运行相同策略；PR 正文契约要求包含
`## Summary` 与 `## Validation`。完整工作流见
[开发指南](docs/development/guide.md)，Standard 证据矩阵见
[delivery-metrics.md](docs/reference/delivery-metrics.md)。

## 限制

- 仅支持 OpenWrt 稳定版 `v25.12.7` 通道；主线 snapshot 通道已退役。
- TurboACC 安装脚本与 feed 提交固定在 `scripts/build-firmware` 中。上游安装
  脚本内部会克隆其默认分支，因此复制的 TurboACC 载荷可能与固定的安装脚本
  修订不一致。
- 仓库门禁或 `--prepare-only` 不能证明完整固件编译及实机刷写验收。
- 真实家庭/办公网络拓扑和在线路由器状态属于私有 Homelab 真相来源，不属于
  这个公开固件仓库。

## 致谢

本固件基于以下上游工作构建：

- [OpenWrt](https://github.com/openwrt/openwrt) — 基础系统、Filogic 目标与
  AN8855 交换机驱动（稳定发行版 `v25.12.7`）
- [kenzok8/small-package](https://github.com/kenzok8/small-package) —
  可选 `luci-app-openclash` 及其他软件包
- [mufeng05/turboacc](https://github.com/mufeng05/turboacc) — TurboACC 加速、
  fullcone NAT 及内核/防火墙补丁
- [huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan)
  — MaoFan LuCI 主题与仪表盘
- [tokisaki-galaxy/luci-app-tailscale-community](https://github.com/tokisaki-galaxy/luci-app-tailscale-community)
  — Tailscale 社区 LuCI 应用
- [vernesong/OpenClash](https://github.com/vernesong/OpenClash) — 由
  `small-package` feed 维护的 OpenClash 上游

## 文档

- [文档门户](docs/README.md) — 权威归属、语言契约与呈现契约
- [仓库索引](INDEX.md) — 路径职责地图
- [开发指南](docs/development/guide.md)
- [路由器运维](docs/operations/home-router.md)
- [路由器固件参考](docs/reference/router-state.md)
- [交付指标与证据](docs/reference/delivery-metrics.md)
- [补丁归属台账](patches/README.md)
- [脚本入口说明](scripts/README.md)

## 许可证

GPL-2.0，与 OpenWrt 保持一致。
