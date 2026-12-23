# patches

Navigation: [Documentation portal](../docs/README.md) ·
[README.md](../README.md) · [Repository index](../INDEX.md)

## Responsibility

Owns the downstream delta that upstream OpenWrt mainline does not provide:
the `xiaomi_mi-router-ax3000t-an8855` single-UBI board target.

Upstream OpenWrt provides the AN8855 *switch driver*, but does not define an
`xiaomi_mi-router-ax3000t-an8855` single-UBI *board target* (verified
2026-09-22 against upstream HEAD: only the stock `ax3000t` and
`ax3000t-ubootmod` devices exist). The board target therefore stays a
downstream delta until upstream gains an equivalent. The `openwrt-24.10`
channel and its patches were retired.

## Edit here

| Path | Role |
| --- | --- |
| `common/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts` | Shared single-UBI device tree. Its only upstream include (`mt7981b-xiaomi-mi-router-ax3000t.dtsi`) exists on mainline. |
| `main/0001-add-an8855-target.patch` | Mainline target patch. Applies cleanly (zero offsets) at `VERIFIED_COMMIT`. |
| `VERIFIED_COMMIT` | Static recovery lock for the mainline channel. |

`scripts/build-firmware` copies the shared DTS and dry-runs then applies
`patches/main/` before compiling. Advancing `VERIFIED_COMMIT` is an
intentional repository change: resolve upstream to an exact SHA, dry-run the
patches, complete a mainline build, then record the SHA with its verification
note. Builds never mutate it.

## Boundaries

- One delta per demonstrated upstream gap. Do not carry patches merely because
  they exist, and do not drop them merely because upstream names something
  similar.
- Each entry is classified `required-downstream`, `equivalent-upstream`,
  `backport`, or `local-policy`. All entries here are `required-downstream`.
- No upstream working-tree edits: a fresh clone must be reproducible by
  applying these files, never by relying on uncommitted changes.
- Fail loud, not silent: the entrypoint dry-runs the mainline patch, so an
  upstream context change breaks the build instead of persisting unnoticed.

## Maintenance

Update this README when a patch is added or removed, when a delta's ownership
status changes (for example upstream gains the target), or when a removal
condition is met. Full-compile proof comes from a local channel build, not
from this ledger.
