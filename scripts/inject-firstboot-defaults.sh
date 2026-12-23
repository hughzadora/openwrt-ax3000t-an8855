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
#   2) Wi-Fi radios disabled until the owner configures secure credentials
#   3) MaoFan registered as the default LuCI theme
#   4) ttyd terminal and UPnP enabled only on the trusted wired LAN interface
#      (UPnP retains secure_mode so LAN clients cannot forward arbitrary ports)

# --- LAN IP ---
uci -q set network.lan.ipaddr='192.168.31.1'
uci -q set network.lan.netmask='255.255.255.0'
uci -q commit network

# --- Wi-Fi remains disabled until secure credentials are configured ---
# An open SSID would make the LAN-only web terminal reachable by nearby
# unauthenticated clients. Configure encryption and credentials, then enable
# the radios from LuCI or UCI.
for radio in radio0 radio1; do
    [ -n "$(uci -q get wireless.$radio)" ] || continue
    uci -q set wireless.$radio.disabled='1'
done
uci -q commit wireless

# --- Default LuCI theme (MaoFan) ---
if [ -f /etc/config/luci ]; then
    uci -q set luci.themes.Maofan='/luci-static/maofan'
    uci -q set luci.main.mediaurlbase='/luci-static/maofan'
    uci -q commit luci
fi

# --- ttyd web terminal: LAN only ---
if [ -f /etc/config/ttyd ]; then
    uci -q set ttyd.@ttyd[0].enable='1'
    uci -q set ttyd.@ttyd[0].interface='@lan'
    uci -q set ttyd.@ttyd[0].port='7681'
    uci -q commit ttyd
    /etc/init.d/ttyd enable 2>/dev/null || true
fi

# --- UPnP IGD: internal LAN only, secure_mode retained ---
if [ -f /etc/config/upnpd ]; then
    uci -q set upnpd.config.enabled='1'
    uci -q set upnpd.config.enable_upnp='1'
    uci -q set upnpd.config.enable_natpmp='0'
    uci -q set upnpd.config.secure_mode='1'
    uci -q set upnpd.config.internal_iface='lan'
    uci -q set upnpd.config.external_iface='wan'
    uci -q commit upnpd
    /etc/init.d/miniupnpd enable 2>/dev/null || true
fi

# Apply immediately.
wifi reload 2>/dev/null

exit 0
EOF

chmod +x "$UCIDEF_DIR/99-router-home-custom"
echo "Injected: $UCIDEF_DIR/99-router-home-custom"
