#!/bin/bash
# ============================================================
# Inject first-boot UCI defaults for the AX3000T-AN8855 build
# Called by scripts/build-firmware during mainline preparation.
# ============================================================

set -euo pipefail

OPENWRT_DIR="${1:?Usage: $0 <openwrt-dir>}"

UCIDEF_DIR="$OPENWRT_DIR/package/base-files/files/etc/uci-defaults"
mkdir -p "$UCIDEF_DIR"

cat > "$UCIDEF_DIR/99-router-home-custom" <<'EOF'
#!/bin/sh
# First-boot defaults:
#   1) LAN default IP 192.168.31.1 (Xiaomi convention)
#   2) Wi-Fi enabled on 2.4G / 5G without encryption for initial access
#   3) MaoFan registered as the default LuCI theme

# --- LAN IP ---
uci -q set network.lan.ipaddr='192.168.31.1'
uci -q set network.lan.netmask='255.255.255.0'
uci -q commit network

# --- Wi-Fi enabled + open SSID ---
# The 2.4G and 5G wifi-device sections are normally radio0 / radio1.
for radio in radio0 radio1; do
    [ -n "$(uci -q get wireless.$radio)" ] || continue
    uci -q set wireless.$radio.disabled='0'

    iface="$(uci -q get wireless.$radio | sed -n 's/.*\(default_radio[0-9]*\).*/\1/p')"
    [ -z "$iface" ] && iface="default_$radio"
    if [ -n "$(uci -q get wireless.$iface)" ]; then
        uci -q set wireless.$iface.disabled='0'
        uci -q set wireless.$iface.encryption='none'
        case "$radio" in
            radio0) uci -q set wireless.$iface.ssid='OpenWrt-AX3000T' ;;
            radio1) uci -q set wireless.$iface.ssid='OpenWrt-AX3000T-5G' ;;
        esac
    fi
done
uci -q commit wireless

# --- Default LuCI theme (MaoFan) ---
if [ -f /etc/config/luci ]; then
    uci -q set luci.themes.Maofan='/luci-static/maofan'
    uci -q set luci.main.mediaurlbase='/luci-static/maofan'
    uci -q commit luci
fi

# Apply immediately.
wifi reload 2>/dev/null

exit 0
EOF

chmod +x "$UCIDEF_DIR/99-router-home-custom"
echo "Injected: $UCIDEF_DIR/99-router-home-custom"
