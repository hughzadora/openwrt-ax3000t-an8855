#!/bin/bash
# ============================================================
# Image size validation and flashing manifest summary.
#
# Background: the stock U-Boot enforces an initramfs FIT load limit
# (26 MB boots; 27.9 MB / 34 MB fail and the kernel panics/resets).
# This script validates initramfs artifacts after a build and prints a
# copyable flashing manifest.
#
# Usage (normally called by scripts/build-firmware after make):
#   STRICT=1 scripts/check-image-size.sh <target-dir>
#     target-dir e.g. bin/targets/mediatek/filogic
#   STRICT=1 exits 1 when over the limit (default); STRICT=0 warns only.
# ============================================================

set -euo pipefail

# ---- Tunable thresholds ---------------------------------------
# Stock U-Boot boots up to 26 MB; keep a 1 MB warning margin.
STRICT="${STRICT:-1}"
HARD_LIMIT_MB="${HARD_LIMIT_MB:-26}"
WARN_LIMIT_MB="${WARN_LIMIT_MB:-25}"

# ---- Arguments ------------------------------------------------
TARGET_DIR="${1:?Usage: scripts/check-image-size.sh <target-dir>}"
[ -d "$TARGET_DIR" ] || { echo "[image-size] directory not found: $TARGET_DIR" >&2; exit 1; }

HARD_LIMIT_BYTES=$((HARD_LIMIT_MB * 1024 * 1024))
WARN_LIMIT_BYTES=$((WARN_LIMIT_MB * 1024 * 1024))

fail=0

echo ""
echo "============================================================"
echo " Image size validation (initramfs FIT limit ${HARD_LIMIT_MB}MB)"
echo "============================================================"

# Only the initramfs FIT kernel image (*-initramfs-kernel.bin / *.itb) is
# loaded directly into RAM by stock U-Boot and subject to the size limit.
# *-initramfs-factory.ubi is a NAND UBI container (with UBI headers and
# erase-block alignment) and is not loaded directly by U-Boot, so it is not
# part of the size gate.
files=()
while IFS= read -r f; do
    files+=("$f")
done < <(find "$TARGET_DIR" -maxdepth 1 -type f \
    \( -name '*-initramfs-kernel.bin' -o -name '*-initramfs-kernel.itb' -o -name '*-initramfs.itb' \) \
    | sort)

if [ "${#files[@]}" -eq 0 ]; then
    echo "[image-size] no initramfs artifact found; check whether the image built." >&2
    echo "[image-size] expected directory: $TARGET_DIR" >&2
    exit 1
fi

for f in "${files[@]}"; do
    size=$(stat -c%s "$f" 2>/dev/null || stat -f%z "$f")
    size_mb=$(awk -v s="$size" 'BEGIN{printf "%.1f", s/1048576}')
    flag="OK"
    if [ "$size" -gt "$HARD_LIMIT_BYTES" ]; then
        flag="OVER(FAIL)"
        fail=1
    elif [ "$size" -gt "$WARN_LIMIT_BYTES" ]; then
        flag="WARN"
    fi
    printf "  %-9s  %6s MB  %s\n" "$flag" "$size_mb" "$(basename "$f")"
done

echo ""
if [ "$fail" -eq 1 ]; then
    echo "ERROR: initramfs exceeds the stock U-Boot load limit (${HARD_LIMIT_MB}MB)."
    echo "       Trim kmods/tools in make menuconfig and rebuild, or set STRICT=0 temporarily."
    if [ "$STRICT" = "1" ]; then
        exit 1
    else
        echo "       (STRICT=0: continuing with the known risk)"
    fi
else
    echo "OK: initramfs is within the safe limit (<= ${HARD_LIMIT_MB}MB)."
fi

echo ""
echo "============================================================"
echo " Flashing manifest"
echo "============================================================"
# List flashing artifacts with sha256 checksums.
for pat in '*-initramfs-factory.ubi' '*-squashfs-sysupgrade.bin'; do
    for f in "$TARGET_DIR"/*; do
        [ -e "$f" ] || continue
        case "$(basename "$f")" in
            $pat)
                printf "  %-6s  %s\n" "$(stat -c%s "$f" 2>/dev/null || stat -f%z "$f") bytes" "$(basename "$f")"
                printf "          sha256 %s\n" "$(sha256sum "$f" 2>/dev/null | cut -d' ' -f1)"
                ;;
        esac
    done
done
echo ""
