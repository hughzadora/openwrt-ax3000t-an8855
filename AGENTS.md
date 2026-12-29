# Agent instructions

This repository is a fork of the OpenWrt source tree. Everything outside the
allowlist below is upstream code from `openwrt/openwrt`, branch `openwrt-25.12`,
pinned at tag `v25.12.7` (commit `9b2171e9c4934faed2e074f9075c26686b55b505`).

## Product boundary

Build only Xiaomi Mi Router AX3000T AN8855 with the single UBI partition.
The board ID is `xiaomi,mi-router-ax3000t-an8855`. Do not substitute the
stock dual-UBI or OpenWrt U-Boot profile. The kernel switch driver is upstream.
The native image recipe enforces the stock loader limit on the FIT, not the UBI.

## Repository-owned allowlist

Only these paths are owned by this repository. Everything else is upstream and
must not be edited without a stated reason:

| Area | Path | Purpose |
| ---- | ---- | ------- |
| Board | `target/linux/mediatek/dts/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts`, `target/linux/mediatek/image/filogic.mk`, `target/linux/mediatek/filogic/base-files/etc/board.d/02_network`, `target/linux/mediatek/filogic/base-files/lib/upgrade/platform.sh` | Single UBI, FIT limit, DSA ports, MAC and NAND upgrade |
| Profile | `ax3000t.config`, `package/base-files/files/etc/banner` | Native diffconfig and firmware edition |
| Validation | `.githooks/`, `.github/`, `package.json`, `bun.lock`, `commitlint.config.mjs`, `*-evidence.json`, `scripts/{check-*,*-check,*.mjs}` | Existing repository gates, not firmware inputs |
| TurboACC packages | `package/turboacc/` | fullcone NAT helpers, `luci-app-turboacc`, shortcut-fe |
| Fullcone patches | `package/libs/libnftnl/patches/`, `package/network/utils/nftables/patches/`, `package/network/config/firewall4/patches/`, `package/network/config/firewall/patches/`, `package/network/utils/iptables/patches/` | fullcone NAT support in the upstream packages |
| Kernel patches | `target/linux/generic/hack-6.12/`, `target/linux/generic/pending-6.12/` | shortcut-fe and fullcone kernel support |
| Kernel config | `target/linux/generic/config-6.12` | keeps `CONFIG_SHORTCUT_FE` unset in the kernel |
| First boot | `package/base-files/files/bin/config_generate`, `package/base-files/files/etc/uci-defaults/97-package-mirror`, `.../99-router-services` | first-boot defaults and the new-network marker |
| Third-party feed | `feeds.conf.default` | pinned `small_package` feed that provides `luci-app-openclash` |
| Portal | `README.md`, `README.zh-CN.md` | the project portal |
| CI | `.github/workflows/checks.yml`, `.github/workflows/ci.yml`, `.github/workflows/pull-request.yml` | source checks, Rill gates and PR contract validation |
| Release | GitHub Releases | manually publish artifacts from the Owner-driven build of the exact merged source commit |
| Governance | `AGENTS.md`, `LICENSE` | repository contract and license |

Do not add build wrappers, vendoring scripts, config generators or audit
tooling to this repository. The OpenWrt build system is the build system.

## Patch selection rules

The fullcone patch sets are matched to the pinned upstream package versions.
When upstream bumps a package, re-select the matching variant before rebuilding:

| Package | Upstream version at `v25.12.7` | Patch set in `patches/` |
| ------- | ----------------------------- | ------------------------ |
| `package/libs/libnftnl` | `PKG_VERSION:=1.3.1` | the `1.3.1` rebase; the `1.3.2` rebase does not build against 1.3.1 |
| `package/network/utils/nftables` | `PKG_VERSION:=1.1.6` | the `1.1.6` rebase |
| `package/network/config/firewall4` | `PKG_SOURCE_DATE:=2025-03-17` | the `2025-03-17` rebase |
| `package/network/config/firewall` | `PKG_SOURCE_DATE:=2025-10-03` | upstream patch set, no rebase needed |
| `package/network/utils/iptables` | `PKG_VERSION:=1.8.10` | upstream patch set, no rebase needed |

`libnftnl` and `nftables` need `PKG_FIXUP:=autoreconf`, so the build host
requires `autoconf`, `automake` and `libtool`.

## Working rules

- Keep the pinned upstream revision until the Owner changes it. Updating means
  fetching `upstream/openwrt-25.12`, merging it, then re-checking every patch
  set in the table above.
- Start from `ax3000t.config`; keep the expanded `.config` local. Review
  `./scripts/diffconfig.sh` output before changing the shared profile.
- Keep generated output out of the repository: `feeds/`, `dl/`, `build_dir/`,
  `staging_dir/`, `bin/` and `.config` are upstream-ignored.
- Review provenance and exact revisions before changing external inputs or
  execution behaviour.
- Preserve upstream and inherited OpenWrt license notices. The repository's
  GPL-2.0-only license applies to repository-owned material only and does not
  relicense third-party components.
- Do not claim reproducibility beyond the pinned upstream revision and the
  pinned feed revisions.

## Validation

Use [README.md](README.md) for the native build and recovery sequence. Use
fresh pinned feeds, never overlay old working copies or edit generated files.
Keep personal configuration, credentials, signing keys and artifacts private.
Do not enable a setup AP or substitute eth0 for the DSA bridge. Verify the
actual FIT size, DTB, upgrade metadata, manifest and checksums before release.
Record device tests separately. Do not publish, flash or change existing tags
as part of building. Update the edition in `package.json` and the login banner
together without changing the upstream package version.

Run `bun install --frozen-lockfile --ignore-scripts`, `bun run test:standard`,
`./scripts/repository-check` and `bun run scripts/rebuild-gate.mjs` on the
committed candidate. Bind review and delivery evidence to the exact candidate;
never reuse a previous build as proof of a new one. Use a branch and PR with
Summary and Validation sections. Conventional commits require nonempty `Why:`
and `How:` sections. Keep the English portal and its Chinese mirror aligned.
