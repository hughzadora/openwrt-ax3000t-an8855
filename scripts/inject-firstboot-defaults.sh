#!/bin/bash
# ============================================================
# Inject first-boot UCI defaults for the AX3000T-AN8855 stable build
# Called by scripts/build-firmware during stable preparation.
# ============================================================

set -euo pipefail

OPENWRT_DIR="${1:?Usage: $0 <openwrt-dir>}"

UCIDEF_DIR="$OPENWRT_DIR/package/base-files/files/etc/uci-defaults"
mkdir -p "$UCIDEF_DIR"

cat > "$UCIDEF_DIR/99-router-home-custom" <<'EOF'
#!/bin/sh
# First-boot defaults:
#   1) LAN default IP 192.168.31.1 (Xiaomi convention)
#   2) Default Wi-Fi APs enabled for immediate first-boot setup
#   3) MaoFan registered as the default LuCI theme
#   4) ttyd and UPnP remain disabled while the setup Wi-Fi is open

# --- LAN IP ---
uci -q set network.lan.ipaddr='192.168.31.1'
uci -q set network.lan.netmask='255.255.255.0'
uci -q commit network

# --- First-boot setup Wi-Fi ---
# OpenWrt generates default_radio0/default_radio1 AP sections at boot. Open
# them for immediate setup; the user must set credentials before normal use.
for radio in radio0 radio1; do
    [ -n "$(uci -q get wireless.$radio)" ] || continue
    uci -q set wireless.$radio.disabled='0'
    iface="default_$radio"
    [ -n "$(uci -q get wireless.$iface)" ] || continue
    uci -q set wireless.$iface.disabled='0'
done
uci -q commit wireless

# Keep management services unavailable from the open setup WLAN. They can be
# enabled after the user configures Wi-Fi credentials.
if [ -f /etc/config/ttyd ]; then
    uci -q set ttyd.@ttyd[0].enable='0'
    uci -q commit ttyd
    /etc/init.d/ttyd disable 2>/dev/null || true
fi
if [ -f /etc/config/upnpd ]; then
    uci -q set upnpd.config.enabled='0'
    uci -q set upnpd.config.enable_upnp='0'
    uci -q commit upnpd
    /etc/init.d/miniupnpd disable 2>/dev/null || true
fi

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
