# patches

Navigation: [Documentation portal](../docs/README.md) ·
[README.md](../README.md) · [Repository index](../INDEX.md)

## Responsibility

Owns the downstream delta that upstream OpenWrt stable does not provide:
the `xiaomi_mi-router-ax3000t-an8855` single-UBI board target.

Upstream OpenWrt provides the AN8855 *switch driver* and the stock dual-UBI
`xiaomi_mi-router-ax3000t` board, but does not define an
`xiaomi_mi-router-ax3000t-an8855` single-UBI *board target* (verified
2026-12-23 against `v25.12.7`). The board target therefore stays a downstream
delta until upstream gains an equivalent. The former mainline snapshot channel
and its patches were retired.

## Edit here

| Path | Role |
| --- | --- |
| `common/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts` | Shared single-UBI device tree. Its only upstream include (`mt7981b-xiaomi-mi-router-ax3000t.dtsi`) exists in `v25.12.7`. |
| `stable/0001-add-an8855-target.patch` | Stable target patch. Applies cleanly (zero fuzz) at `VERIFIED_COMMIT`. |
| `VERIFIED_COMMIT` | Static recovery lock for the stable channel. |

`scripts/build-firmware` copies the shared DTS and dry-runs then applies
`patches/stable/` before compiling. Advancing `VERIFIED_COMMIT` is an
intentional repository change: resolve upstream to an exact SHA, dry-run the
patches, complete a stable build, then record the SHA with its verification
note. Builds never mutate it.

## Boundaries

- One delta per demonstrated upstream gap. Do not carry patches merely because
  they exist, and do not drop them merely because upstream names something
  similar.
- The AN8855 compatible joins the stable `CI_UBIPART="ubi"; nand_do_upgrade`
  group in `platform.sh`, never the stock dual-UBI `ubi_kernel` group.
- Each entry is classified `required-downstream`, `equivalent-upstream`,
  `backport`, or `local-policy`. All entries here are `required-downstream`.
- No upstream working-tree edits: a fresh clone must be reproducible by
  applying these files, never by relying on uncommitted changes.
- Fail loud, not silent: the entrypoint dry-runs the stable patch, so an
  upstream context change breaks the build instead of persisting unnoticed.

## Maintenance

Update this README when a patch is added or removed, when a delta's ownership
status changes (for example upstream gains the target), or when a removal
condition is met. Full-compile proof comes from a local channel build, not
from this ledger.
