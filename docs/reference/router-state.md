# AX3000T AN8855 Firmware State and Upgrade Reference

> This document keeps only public hardware, firmware layout and upgrade
> conclusions. Real household/office network topology, Tailscale nodes, SSIDs,
> hostnames, user paths and runtime addresses are not recorded in this public
> repository.

Navigation: [Documentation portal](../README.md) ·
[README.md](../../README.md) · [Repository index](../../INDEX.md) ·
[Development guide](../development/guide.md)

## 1. Device summary

| Item | Value |
| --- | --- |
| Model | Xiaomi Mi Router AX3000T |
| Hardware revision | AN8855 external switch variant |
| SoC | MediaTek MT7981 (Filogic 820), aarch64 Cortex-A53 |
| RAM | 256 MB |
| Flash | 128 MB SPI-NAND |
| board_name | `xiaomi,mi-router-ax3000t-an8855` |
| U-Boot | Stock U-Boot |

## 2. Verified core conclusions

The stock AX3000T target in upstream OpenWrt uses a dual-partition layout,
while the AN8855 approach verified by this project uses a single UBI layout.
The two cannot be exchanged directly without confirming the partition layout
and bootloader behavior.

The project has verified:

- the AN8855 single-UBI target boots persistently under stock U-Boot;
- the corresponding DTS, device definition, upgrade script and network board
  configuration are captured in repository patches;
- after a fresh clone of upstream OpenWrt, project scripts must reapply the
  patches instead of relying on uncommitted upstream working-tree changes;
- LuCI 26 no longer runs in legacy Lua mode, so applications that still depend
  on Lua need the upstream compatibility mechanism.

## 3. Single-UBI layout reference

The tested layout uses one UBI system partition containing:

| Volume | Purpose |
| --- | --- |
| `kernel` | Kernel image |
| `fit` | FIT kernel |
| `rootfs` | squashfs read-only root filesystem |
| `rootfs_data` | Writable overlay |

For exact offsets, sizes and generation rules, the repository DTS, `filogic.mk`
patch and build scripts are authoritative; this document is not a second
configuration source.

## 4. Captured files

- `patches/main/`: mainline device definition, upgrade path and network board
  rule patches;
- `patches/common/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts`: AN8855
  single-UBI DTS;
- `scripts/build-firmware`: repository-native build entrypoint (resolve
  upstream, apply patches, compile, validate, archive);
- `patches/VERIFIED_COMMIT`: verified static upstream baseline for the
  mainline channel.

## 5. Upgrade principles

1. Confirm the current board, partition layout and bootloader before flashing.
2. Do not `sysupgrade` stock dual-partition firmware directly onto the AN8855
   single-UBI layout.
3. For cross-layout migration, use the project-verified initramfs transition
   flow.
4. `sysupgrade -n` does not keep the old configuration; confirm the target
   image and recovery path before using it.
5. Keep the stock recovery mode as the rescue path; do not make forced writes
   that bypass validation a routine procedure.

A vendor recovery page may use its default management address; that address is
generic device information and does not represent the maintainer's current
home network configuration.

## 6. Build and flash verification

Public verification records may include:

- target device model and board name;
- kernel / OpenWrt baseline;
- image type;
- partition layout;
- whether boot succeeded;
- functional results for LuCI, drivers and network interfaces.

Before committing logs, remove or replace:

- PPPoE username and password;
- Wi-Fi SSID and password;
- MAC addresses;
- real household or office address planning;
- Tailscale IPs, node names, tailnet members and authentication links;
- SSH host inventory;
- local usernames and absolute paths;
- any token, key, cookie or session data.

## 7. Ownership of runtime state

Runtime network state does not belong in this public firmware repository.
Maintain real machine state in a controlled private asset/control-plane
repository protected by its own secret scanning, access control and lifecycle
rules.

This repository owns only reproducible build inputs, patches, generic
operations documentation and technical conclusions without personal
environment identifiers.
