# Development Guide — OpenWrt AX3000T AN8855

Development-facing guide for building, customizing, and troubleshooting this
firmware repository.

Authoritative owners for the facts this guide does not own:

- documentation portal and presentation contract:
  [docs/README.md](../README.md)
- repository index: [INDEX.md](../../INDEX.md)
- onboarding and flashing: [README.md](../../README.md)
- runtime configuration patterns: [home-router.md](../operations/home-router.md)
- device/firmware state and upgrade rules: [router-state.md](../reference/router-state.md)
- delivery metrics and Standard evidence:
  [delivery-metrics.md](../reference/delivery-metrics.md)
- downstream patch ownership: [patches/README.md](../../patches/README.md)
- build/release entrypoints: [scripts/README.md](../../scripts/README.md)

## Build Environment

### Host Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| OS | Linux x86_64 (WSL2 supported) | Ubuntu 22.04+ / Debian 12+ |
| RAM | 8 GB | 16 GB+ |
| Disk | 80 GB free | 150 GB+ (for ccache/sstate) |
| Repository tooling | Bun 1.5.0 | Pinned in `package.json` |
| Proxy | SOCKS5 for China mainland | `ALL_PROXY=socks5h://host:port` |

### Required Packages

```bash
# Debian/Ubuntu
sudo apt update && sudo apt install -y \
    build-essential clang flex bison g++ gawk gcc-multilib g++-multilib \
    gettext git libncurses-dev libssl-dev python3 python3-setuptools \
    curl rsync swig unzip zlib1g-dev file wget ccache

# Arch Linux
sudo pacman -S --needed base-devel gcc git ncurses openssl python3 curl rsync swig unzip zlib ccache
```

### Build Performance

| Strategy | First build | Rebuild (ccache) |
|----------|-------------|------------------|
| `-j$(nproc)` | 2–6 hours | 30 min |
| ccache hit rate | ~13% | 60%+ |
| `ALL_PROXY` | 1.2 KB/s → 34 MB/s | n/a |

## Build Process Deep Dive

### What `scripts/build-firmware` Does

Single repository-native build entrypoint (`--channel stable` only):

```bash
# Resolve OpenWrt stable release v25.12.7 to an exact peeled SHA (defaults
# to the static recovery lock in patches/VERIFIED_COMMIT; --upstream-sha may
# only restate that lock or the released tag), clone, copy the shared DTS,
# dry-run then apply
# patches/stable/, verify the target entries, update/install feeds
# (small-package, tailscale-community, MaoFan), run the pinned TurboACC setup
# script, seed the config (TurboACC, tailscale-community, ttyd, UPnP, MaoFan,
# USTC stable APK mirror), and inject first-boot defaults...
./scripts/build-firmware --channel stable --prepare-only

# ...then compile, validate images + size gate, collect stable-prefixed
# assets and write build-manifest.json.
./scripts/build-firmware --channel stable
```

Upstream source/build trees live under `build/` (ignored state).

```bash
# Stage 1 (conceptual): resolve upstream SHA, prepare source/feeds/config
#   (including TurboACC setup and the MaoFan feed)
# Stage 2: compile firmware + OpenClash package
# Stage 3: validate images, enforce the 26 MiB initramfs gate
# Stage 4: record build-manifest.json (repo SHA, upstream SHA, artifacts)
```

### Key Patch Details

| File | Purpose |
|------|---------|
| `patches/stable/0001-add-an8855-target.patch` | Adds `Device/xiaomi_mi-router-ax3000t-an8855` to `filogic.mk`; adds AN8855 to the stable `CI_UBIPART="ubi"` group in `platform.sh`; adds AN8855 LAN/WAN/MAC rules in `02_network` |
| `patches/common/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts` | Shared single UBI partition: `partition@600000 { label="ubi"; reg=<0x600000 0x7000000> }` (112MB @ 0x600000) |
| `patches/README.md` | Module ownership: why each delta is still required downstream |
| `patches/VERIFIED_COMMIT` | Static recovery lock for the stable channel (intentional updates only; builds never mutate it) |

### Curated Kernel Module Set

Pre-selected in `defconfig` to fit the 26 MiB initramfs FIT limit:

| Category | Modules |
|----------|---------|
| Memory | `kmod-zram`, `zram-swap` |
| Firewall/NAT | `kmod-ipt-core`, `kmod-nft-*`, `kmod-nft-offload`, `kmod-nf-nathelper` |
| Tunnels | `kmod-wireguard`, `kmod-tun`, `kmod-veth`, `kmod-tcp-bbr` (also used by TurboACC BBR) |
| QoS | `kmod-sched-cake`, `kmod-sched-fq-pie`, `tc-full` |
| Filesystem | `kmod-fs-ext4` |
| Diagnostics | `tcpdump`, `conntrack`, `ipset`, `ip-full`, `ip-bridge`, `iperf3`, `ethtool`, `mtr`, `nlbwmon` |

**Excluded** (to fit the size budget): USB/storage kmods (btrfs, xfs,
usb-core, etc.), exotic tunnels (l2tp, team, macsec), heavy filesystems.

### Image Size Validation

```bash
# Runs automatically in the build stage; manual:
STRICT=1 ./scripts/check-image-size.sh build/upstream-stable/bin/targets/mediatek/filogic
```

Validates `*-initramfs-kernel.bin` (FIT) ≤ 26 MiB. **Excludes**
`*-initramfs-factory.ubi` (UBI container, not loaded by U-Boot directly).

## Customization

### Changing Target Profile

```bash
cd build/upstream-stable
make menuconfig
# Target System: MediaTek Ralink ARM
# Subtarget: Filogic 820/830 (MT7981/MT7986)
# Target Profile: Xiaomi Mi Router AX3000T (AN8855)  ← MUST SELECT THIS
```

### Adding Kernel Modules

```bash
make menuconfig
# Kernel modules → [category] → select desired kmods
# Rebuild: make -j$(nproc) V=s
```

### Stable build notes

Only OpenWrt stable release `v25.12.7` is built; the former mainline snapshot
channel is retired. `scripts/build-firmware` resolves the `v25.12.7` peeled
commit, pins it in `patches/VERIFIED_COMMIT`, applies `patches/stable/`,
installs pinned feeds (`kenzok8/small-package`, `tokisaki-galaxy/luci-app-tailscale-community`,
`huladabang/luci-theme-maofan`), runs the pinned TurboACC setup script, and
seeds TurboACC, `luci-app-tailscale-community`, ttyd, `luci-app-upnp`, MaoFan
and the USTC stable APK mirror. First-boot defaults open the generated `OpenWrt`
setup APs on LAN and set the address to `192.168.31.1`; they disable ttyd and
UPnP until the user secures Wi-Fi. Connect after the wired flash, create a root
password and configure WPA2/WPA3 credentials immediately. The setup AP is open,
so nearby people may connect first; flash in a trusted location and secure it
promptly.

- `stable` builds report `OpenWrt 25.12.7` in LuCI / `/etc/openwrt_release`,
  not `SNAPSHOT rXXXX`.
- OpenClash is selected as `m` from `small-package` and built separately; its
  `dnsmasq-full` dependency replaces the default dnsmasq when installed.
- The setup-script URL and feed commits are pinned. TurboACC's setup script
  internally clones its default branch, so copied TurboACC payload files can
  drift independently of the pinned script revision.
- The seed enables `CONFIG_IMAGEOPT` and `CONFIG_VERSIONOPT` so
  `CONFIG_VERSION_REPO="https://mirrors.ustc.edu.cn/openwrt/releases/25.12.7"`
  is embedded in the generated APK distfeeds.

### Custom Feed / Package

```bash
# Add to feeds.conf before ./scripts/feeds update -a
src-git custom https://github.com/user/repo.git

# Or add to package/feeds/ manually, then:
./scripts/feeds install -a -p custom
```

## Troubleshooting

### Build Failures

| Symptom | Diagnosis | Fix |
|---------|-----------|-----|
| `fakeroot` hangs at `package/libs/toolchain/compile` | Stale `faked` daemon | `kill -9 $(pgrep -f 'faked\|fakeroot')` |
| Download <10 KB/s | No proxy configured | `export ALL_PROXY=socks5h://host:port` |
| `find: relative path in PATH` (WSL) | Windows PATH pollution | `PATH=$(echo "$PATH" \| tr ':' '\n' \| grep -v '^/mnt/' \| tr '\n' ':') make ...` |
| `GnuTLS recv error (-110)` | Direct GitHub connection failed | Use proxy; or `git config --global url."https://github.com/".insteadOf git://github.com/` |
| `Patch failed! No file to patch` (kernel prepare) | An OpenWrt-internal make variable (`PATCH_DIR`, `FILES_DIR`, `KDIR`) is pre-defined in the environment | Unset it; never export names OpenWrt's Makefiles define |
| `No more mirrors to give up` | Corrupted download in `dl/` | `rm dl/<bad-file>*` and retry |

### Runtime Issues (Post-Flash)

| Symptom | Diagnosis | Fix |
|---------|-----------|-----|
| Sysupgrade → bootloop to recovery | Wrong target (dual-partition) | Must use `xiaomi_mi-router-ax3000t-an8855` single-UBI |
| OpenClash installed but no LuCI menu | Missing Lua runtime (LuCI 26) | `apk add luci-compat && /etc/init.d/uhttpd restart` |
| `fw_printenv` missing | `uboot-envtools` not configured | Not needed; stock U-Boot managed by upgrade scripts |
| Tailscale `logged out` | WAN down → no control plane | Restore WAN; `tailscaled` auto-reconnects via `procd respawn` |

### Image Size Issues

```bash
# Check current initramfs size
ls -lh bin/targets/mediatek/filogic/*initramfs-kernel.bin

# If >26 MiB: reduce kmods in menuconfig
# Common culprits: kmod-fs-*, kmod-usb-*, kmod-crypto-*
```

## Contribution Workflow

### Before PR

```bash
# 1. Validate the stable contract (no compilation)
./scripts/build-firmware --channel stable --prepare-only

# 2. Run the repository gates
./scripts/repository-check

# 3. Full builds run locally; see README "Building and releasing".
```

### Commit Convention

Commits follow Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`,
`chore:`, `ci:`) with non-empty `Why:` and `How:` body sections:

```text
feat(build): install TurboACC during preparation

Why:
The stable image needs the TurboACC LuCI application and its kernel patches.

How:
Run the upstream TurboACC setup script in the source tree and select luci-app-turboacc in the config seed.
```

Enable the native hook once per clone:

```bash
git config core.hooksPath .githooks
```

The same policy runs in the hosted `Commit policy` CI job. Section content may
follow on the same line or subsequent lines. Real merge commits (more than one
parent) are exempt in both the hook and CI; every non-merge commit must comply.
Release history lives in tags and GitHub Releases, not in a changelog file.

### PR Checklist

- [ ] Stable build contract validated (`--prepare-only`)
- [ ] Image size gate understood (initramfs FIT ≤ 26 MiB enforced in build)
- [ ] Docs updated where a user-facing fact changed
- [ ] No secrets or personal environment data in the diff

## Verification

### Local Gates

```bash
# Repository validation (required files, shell syntax, format, links)
./scripts/repository-check

# Individual presentation checks
./scripts/check-format
./scripts/check-links

# Rill Standard evidence, rebuild structure and commit policy
bun install --frozen-lockfile
bun run test:standard
# Run after the candidate changes are committed; this compares Git trees.
bun run scripts/rebuild-gate.mjs
./scripts/standard-evidence-check.mjs standard-evidence.json draft
./scripts/commit-policy-check main..HEAD

# Shell and JavaScript syntax
for s in scripts/*.sh scripts/build-firmware scripts/commit-policy-check \
  scripts/publish-release scripts/pull-request-check scripts/repository-check \
  .githooks/commit-msg; do
  sh -n "$s" 2>/dev/null || bash -n "$s"
done
python3 -c 'import ast; ast.parse(open("scripts/check-format").read()); ast.parse(open("scripts/check-links").read())'
# JavaScript syntax only (bun --check runs test files)
for s in commitlint.config.mjs scripts/standard-evidence-check.mjs \
  scripts/standard-acceptance.mjs scripts/standard-evidence.mjs \
  scripts/rebuild-gate.mjs scripts/rebuild-gate.test.mjs; do
  bun build --no-bundle --external '*' --outfile=/dev/null "$s"
done

# Stable contract without compiling
./scripts/build-firmware --channel stable --prepare-only
```

### CI

GitHub Actions defines only the cheap project-native gates
(`repository-check`, patch-ledger consistency, entrypoint contract), the
`Commit policy` job and the PR body contract. Firmware is never compiled in
CI: automatic Actions builds are retired because the round-trip debug cycle was
too long. The workflows run on pull requests and pushes to `main`.

## References

- [Documentation portal](../README.md) — authoritative ownership and
  presentation contract
- [Repository index](../../INDEX.md) — path responsibility map
- [README.md](../../README.md) — onboarding, flashing, build/release commands
- [home-router.md](../operations/home-router.md) — runtime configuration patterns
- [router-state.md](../reference/router-state.md) — device/firmware state
- [delivery-metrics.md](../reference/delivery-metrics.md) — delivery metrics and
  Standard evidence
- [patches/README.md](../../patches/README.md) — downstream patch ownership
- [scripts/README.md](../../scripts/README.md) — build/release entrypoints
- OpenWrt Build System: https://openwrt.org/docs/guide-developer/build-system/start
