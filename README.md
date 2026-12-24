# OpenWrt AX3000T (AN8855)

Reproducible OpenWrt **stable release** firmware for the Xiaomi Mi Router AX3000T
**AN8855 switch variant**. The project adds the board support and single-UBI layout
missing from upstream, and builds against the pinned OpenWrt `v25.12.7` release.

![CI](https://github.com/hughzadora/openwrt-ax3000t-an8855/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/license-GPL--2.0-blue.svg)
[License](#license) · [Documentation portal](docs/README.md) ·
[Repository index](INDEX.md) · [Development guide](docs/development/guide.md) ·
[简体中文](README.zh-CN.md)

## Table of contents

- [Compatibility and safety](#compatibility-and-safety)
- [About](#about)
- [Prepare a build host](#prepare-a-build-host)
- [Build step by step](#build-step-by-step)
- [Inspect and verify artifacts](#inspect-and-verify-artifacts)
- [Flash and first boot](#flash-and-first-boot)
- [Troubleshooting](#troubleshooting)
- [Recovery](#recovery)
- [Release](#release)
- [Limitations](#limitations)
- [Repository map](#repository-map)
- [Contribution and validation](#contribution-and-validation)
- [Acknowledgements](#acknowledgements)
- [Documentation](#documentation)
- [License](#license)

## Compatibility and safety

This firmware is **only for the Xiaomi AX3000T AN8855 hardware variant**. The
AN8855 target uses one UBI system partition. The ordinary AX3000T target uses a
different, dual-partition layout. Never use an image for one layout on the other.
Confirm the board and current partition layout before any write. An incorrect
image or interrupted flash can make the router unbootable.

The stock U-Boot load limit is 26 MiB for the initramfs FIT kernel image. The
build enforces this limit. It applies to `*-initramfs-kernel.bin` / FIT files;
the factory UBI container is not the file U-Boot loads directly.

## About

This repository is a downstream build contract for one specific AX3000T
hardware variant, not a fork of OpenWrt. The repository control branch is
`main`; the build channel is `stable`. These names describe different things.
`stable` is pinned to OpenWrt `v25.12.7` and the exact source SHA in
`patches/VERIFIED_COMMIT`. The AN8855 target patch and DTS are maintained
downstream until upstream provides an equivalent target.

The image includes LuCI, Tailscale and its community LuCI app, TurboACC, ttyd,
UPnP, and the MaoFan theme/dashboard. On first boot, OpenWrt advertises the
open `OpenWrt` setup network so you can connect wirelessly after the wired flash
and continue in LuCI. Set the root password and Wi-Fi encryption immediately.
OpenClash is built as a separate APK so the initramfs remains within the
bootloader limit.
After first boot, LuCI reports OpenWrt `25.12.7`, not `SNAPSHOT`. Package
selection is owned by [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh);
first-boot defaults are owned by
[scripts/inject-firstboot-defaults.sh](scripts/inject-firstboot-defaults.sh).
Real household/office network topology and live router state belong in the
private Homelab repository, not here.

## Prepare a build host

- Use Linux x86_64. WSL2 is supported; keep the repository and build tree in the
  Linux filesystem, not under `/mnt/c`, for reliable permissions and I/O.
- Have at least 8 GB RAM and 80 GB free disk space; 16 GB RAM and 150 GB free
  disk space are more comfortable for a full build.
- Use a normal, non-root account with `sudo` for package installation.
- Use Bun 1.5.0 for repository governance commands (`bun install --frozen-lockfile`);
  firmware compilation itself uses the OpenWrt build toolchain.
- Keep a stable network connection. Preparation fetches OpenWrt feeds and
  pinned third-party sources; a full build downloads and compiles much more.
- If downloads need a proxy, configure it in the current shell, for example
  `export ALL_PROXY=socks5h://proxy-host:port`. Do not commit proxy credentials.

On Debian or Ubuntu, install the packages listed by the OpenWrt build guide and
used by this repository:

```sh
sudo apt update
sudo apt install -y build-essential clang flex bison g++ gawk gcc-multilib \
  g++-multilib gettext git libncurses-dev libssl-dev python3 \
  python3-setuptools curl rsync swig unzip zlib1g-dev file wget ccache
```

For Arch Linux, see the package list in the
[development guide](docs/development/guide.md). Other distributions should use
their native equivalents. The build entrypoint also needs `patch`, `make`,
`gcc`, `curl`, `git`, standard shell tools and `nproc` when available.

## Build step by step

Clone the repository and enter it:

```sh
git clone https://github.com/HughZadora/openwrt-ax3000t-an8855.git
cd openwrt-ax3000t-an8855
```

Check that the host has enough free space and that the intended output path does
not contain artifacts from a previous build. The default source and output paths
are `build/upstream-stable` and `build/out-stable`; all generated state is
ignored by Git. Begin a new build in a fresh clone, or pass absolute,
previously unused paths with `--source-dir` and `--output-dir` (the build script
changes into the source directory before compiling). Do not delete an existing
output directory until you have inspected or backed up anything you need from it.

First run the preparation stage. It resolves the pinned source, applies the
AN8855 patch and DTS, fetches/installs feeds, prepares TurboACC and generates
the target configuration. This can take time and requires network access, but
does not compile firmware:

```sh
./scripts/build-firmware --channel stable --prepare-only
```

Success ends with `prepare-only: contract validated (resolve+prepare+defconfig),
no compilation` and prints the upstream and repository SHAs. If preparation
fails, keep the terminal output and inspect the first failing command before
retrying. Do not proceed to flash based on a prepare-only result.

Then build the firmware and separate OpenClash APK:

```sh
./scripts/build-firmware --channel stable
```

A first full build can take several hours. The command compiles, checks the
initramfs size and required image files, then writes the artifacts and manifest
to `build/out-stable/`. Its build log is `build/out-stable/build.log` after a
successful run; a failed build log may remain beside the output directory as
`build/out-stable-build.log`.

## Inspect and verify artifacts

Expected output files under `build/out-stable/`:

- `stable-*-initramfs-factory.ubi` — temporary RAM boot image for the AN8855
  single-UBI transition flow;
- `stable-*-squashfs-sysupgrade.bin` — persistent firmware image;
- `stable-luci-app-openclash*.apk` — separately built OpenClash package;
- `SHA256SUMS.txt` — checksums of the three artifacts on a clean output path;
- `build-manifest.json` — channel, upstream tag and SHA, feed SHAs, repository
  SHA, build time and artifact names;
- `build.log` — successful full build log.

Check that the expected files exist and verify the listed checksums from the
output directory:

```sh
(
  cd build/out-stable || exit 1
  ls -lh stable-*-initramfs-factory.ubi \
    stable-*-squashfs-sysupgrade.bin stable-luci-app-openclash*.apk \
    SHA256SUMS.txt build-manifest.json
  sha256sum -c SHA256SUMS.txt
)
```

All entries must report `OK`. The checksum file is generated by the build
script before it writes the manifest and final log. Therefore, for unambiguous
verification, build into a fresh output directory; do not reuse a directory
containing older files or an earlier checksum file. If the checksum check fails,
stop and rebuild into a new empty path rather than bypassing the check.

Read `build-manifest.json` and confirm `channel` is `stable`, the upstream SHA
matches the intended pinned build, and the repository SHA is the source revision
you intended to build. A GitHub Release checksum file is generated separately
and covers the staged release assets, including release manifests.

## Flash and first boot

Before flashing, connect by wired Ethernet and confirm the exact device and
current layout. If OpenWrt boots, inspect its board and partition information:

```sh
ubus call system board
cat /proc/mtd
```

For this project, the board response must identify `xiaomi,mi-router-ax3000t-an8855`.
In `/proc/mtd`, the system partition must be named `ubi` and have size `07000000`
hexadecimal (112 MiB). The project DTS places it at offset `00600000` hexadecimal;
`/proc/mtd` does not report offsets, so that part cannot be checked with this
command. A stock dual-partition device typically reports separate `ubi` and
`ubi_kernel` partitions. If the board name or partition names/sizes differ or
are missing, stop: this is not a confirmed match for the project image.
Follow the initramfs transition instructions validated for the device and current
firmware. Do not copy a generic forced `mtd` command from an unrelated AX3000T
guide. Once the router is running the confirmed AN8855 single-UBI initramfs, use
the matching AN8855 sysupgrade image according to the project’s verified upgrade
procedure.

`sysupgrade -n` discards the previous configuration. Confirm that you can
reconfigure the device and that the recovery path is available before using it.
Do not cross-flash directly between the stock dual-partition target and this
single-UBI target.

On first boot, connect to the open `OpenWrt` Wi-Fi network from a device on the
router's trusted physical LAN side, then open `http://192.168.31.1` in LuCI.
Create a strong root password and configure WPA2/WPA3 credentials before normal
use. The setup network has no Wi-Fi password, so nearby people may connect first;
perform the wired flash in a trusted location and secure the router immediately.
The first-boot defaults keep ttyd and UPnP disabled. OpenClash is optional and
installed separately from its APK. After recovery or upgrade, confirm LAN access,
WAN/link status, board identity and firmware version; reboot once to verify
system and configuration persistence.

## Troubleshooting

| Symptom | Check | Safe next step |
| --- | --- | --- |
| `--prepare-only` cannot fetch a source/feed | Network, DNS, proxy and the first failed URL in the output | Restore connectivity or set `ALL_PROXY`, then rerun preparation; do not change the source pin to work around a transient fetch error. |
| Patch dry-run fails or target is missing | Upstream SHA and patch error context | Stop. The pinned baseline/patch contract needs investigation; do not force-apply the patch. |
| `feeds update` or TurboACC setup fails | First network or script error and available disk space | Fix the reported dependency/network issue, then rerun preparation. Keep the error log for diagnosis. |
| `make` reports missing host tools or runs out of memory/disk | Available RAM, swap, free space and the first compiler error | Install the missing package or reduce parallelism with `--jobs N`; free space before retrying. |
| Initramfs size gate fails | `*-initramfs-kernel.bin` size and selected packages | Reduce optional packages in a controlled build configuration and rebuild. Do not use `STRICT=0` for a flash candidate. |
| Expected image or OpenClash APK is missing | Build log and selected target/profile | Stop and inspect the earliest build error. Never substitute an image for another AX3000T layout. |
| `sha256sum -c` fails | Whether the output path held files from an earlier build | Preserve the directory for diagnosis and build again to a new, empty output path. |
| Device boots to recovery or is unreachable after a write | Image target, current layout, power and wired connection | Stop repeated writes; identify the current state using the recovery section below. |

More build diagnostics are in the
[development guide](docs/development/guide.md). Do not publish logs containing
credentials, SSIDs, MAC addresses, private IP plans, Tailscale identities or
local user paths.

## Recovery

Choose the row that matches the device’s actual state. If the board variant or
partition layout is unknown, stop before writing anything and identify it first.

| Device state | Action |
| --- | --- |
| Stock firmware, dual-partition layout | Do not run this project’s sysupgrade image directly. Use only the verified initramfs transition procedure for this exact AN8855 device and stock recovery state. If that procedure is unavailable or the image cannot be authenticated, stop and use the vendor recovery path. |
| Confirmed AN8855 single-UBI OpenWrt boots | Back up configuration and preserve a known recovery route. Use the matching AN8855 sysupgrade image and follow the project upgrade procedure; `-n` means configuration is erased. |
| Confirmed AN8855 initramfs boots in RAM | Verify board identity and image provenance, then use the matching persistent sysupgrade image. If either is uncertain, do not write. |
| Router does not boot normally | Stop repeated flash attempts. Use the documented stock/vendor recovery path for the exact hardware and current state, or seek hardware-specific recovery support. This repository does not define a universal button sequence or forced partition write. |

For any recovery attempt, first disconnect other network links, use a known-good
power supply and wired Ethernet, and record the LEDs and current boot/recovery
screen without changing partitions. Confirm the exact model, image filename and
SHA-256 against the build or Release checksum. If the vendor recovery procedure
for this hardware is known and available, follow that procedure exactly; if not,
stop and obtain hardware-specific instructions before writing. Once OpenWrt
boots, confirm LAN access, WAN/link status, board identity and firmware version;
then reboot once and confirm the system and configuration persist. On the first
boot, connect to the open `OpenWrt` setup network and secure root and Wi-Fi
credentials immediately; ttyd and UPnP start disabled.

The recovery principles and layout facts are maintained in
[router-state.md](docs/reference/router-state.md). A successful build or
published Release is not proof of physical flash or recovery acceptance.

## Release

Firmware is built locally; GitHub Actions runs repository gates, not firmware
compilation. After verifying a build, preview a deliberate SemVer release tag
and then publish it:

```sh
./scripts/publish-release --tag v1.2.3 --dry-run
./scripts/publish-release --tag v1.2.3
```

The publisher refuses an existing tag/release and targets the repository commit recorded in the manifest. The Release contains
`manifest-stable.json` alongside the three build artifacts. Verify the four
listed release files from a freshly downloaded asset directory:

```sh
(
  cd /path/to/downloaded-release-assets || exit 1
  sha256sum -c SHA256SUMS.txt
)
```

All four entries must report `OK`. A Release proves that artifacts were built and
published, not that a router passed physical acceptance.

## Limitations

- Only the OpenWrt stable `v25.12.7` channel is supported.
- First boot provides an open `OpenWrt` setup AP so wireless configuration is
  immediately reachable after wired flashing. Secure root and Wi-Fi credentials
  promptly; ttyd and UPnP remain disabled.
- The pinned TurboACC setup script clones its payload repository's default branch;
  that nested payload is not fully pinned by this build contract.
- Repository gates and `--prepare-only` do not prove a full firmware build or
  physical flash/recovery acceptance.
- Real network topology and live router state belong in the private Homelab
  source of truth, not this public repository.

## Repository map

See [INDEX.md](INDEX.md) for the full path ownership map.

| Path | Purpose |
| --- | --- |
| `scripts/build-firmware` | Single supported build entrypoint |
| `scripts/publish-release` | Immutable GitHub Release publisher |
| `scripts/generate-config-seed.sh` | Build-time package and target selection |
| `scripts/inject-firstboot-defaults.sh` | First-boot device defaults |
| `scripts/check-image-size.sh` | 26 MiB initramfs FIT gate |
| `patches/` | AN8855 downstream delta and ownership ledger |
| `docs/` | Development, operations and hardware references |
| `build/` | Ignored local source, build and output state |

## Contribution and validation

Install repository governance tools and run the native validation gate:

```sh
bun install --frozen-lockfile
./scripts/repository-check
```

The gate checks required files, script syntax, pinned Actions, generated output,
formatting and relative Markdown links. Commits use Conventional Commits and
must include non-empty `Why:` and `How:` sections. Enable the native commit hook
once per clone:

```sh
git config core.hooksPath .githooks
```

PRs require `## Summary` and `## Validation`. The hosted checks validate the PR
head; they do not compile firmware. See the
[development guide](docs/development/guide.md) for contribution details.

## Acknowledgements

This firmware builds on [OpenWrt](https://github.com/openwrt/openwrt),
[kenzok8/small-package](https://github.com/kenzok8/small-package),
[mufeng05/turboacc](https://github.com/mufeng05/turboacc),
[huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan),
[tokisaki-galaxy/luci-app-tailscale-community](https://github.com/tokisaki-galaxy/luci-app-tailscale-community),
and [vernesong/OpenClash](https://github.com/vernesong/OpenClash).

## Documentation

- [Documentation portal](docs/README.md)
- [Repository index](INDEX.md)
- [Development guide](docs/development/guide.md)
- [Router operations](docs/operations/home-router.md)
- [Router firmware and recovery reference](docs/reference/router-state.md)
- [Delivery metrics and rebuild evidence](docs/reference/delivery-metrics.md)
- [Patch ownership ledger](patches/README.md)
- [Build/release scripts](scripts/README.md)

## License

GPL-2.0, consistent with OpenWrt.
