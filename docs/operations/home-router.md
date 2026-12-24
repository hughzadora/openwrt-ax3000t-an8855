# Xiaomi AX3000T (AN8855) OpenWrt / Tailscale Configuration Guide

> This is a public operations guide. Real household/office network addresses,
> Tailscale node identities, Wi-Fi SSIDs, PPPoE credentials and device names
> do not belong in this public repository.

Navigation: [Documentation portal](../README.md) ·
[README.md](../../README.md) · [Repository index](../../INDEX.md) ·
[Development guide](../development/guide.md)

## Project goals

Document generic OpenWrt configuration patterns for the Xiaomi Mi Router
AX3000T (AN8855 switch variant), including:

- PPPoE internet access;
- modem management access on the same WAN port;
- Tailscale subnet routing;
- firewall4 / nftables forwarding;
- dual-band Wi-Fi baseline configuration.

Runtime assets and real network topology belong in a private control plane or
password manager, not in this public repository.

## Device and environment

- Model: Xiaomi Mi Router AX3000T (AN8855)
- Architecture: `aarch64_cortex-a53`
- System: OpenWrt SNAPSHOT / the matching project build
- Login account: `root`

The examples use these placeholders:

- `<LAN_IP>`: router LAN address
- `<LAN_CIDR>`: household LAN CIDR
- `<MODEM_IP>`: modem management address
- `<MODEM_SIDE_IP>`: static address used by the router to reach the modem
- `<TAILSCALE_IP>`: this node's Tailscale address
- `<WIFI_SSID>`: wireless network name

## Single-arm PPPoE + modem management

The WAN interface carries PPPoE; a static `Modem` interface on top of it
provides access to the modem management network. Never commit PPPoE usernames
or passwords.

```sh
uci set network.Modem.device='wan'
uci set network.Modem.proto='static'
uci set network.Modem.ipaddr='<MODEM_SIDE_IP>'
uci set network.Modem.netmask='255.255.255.0'
uci commit network

uci add firewall zone
uci set firewall.@zone[-1].name='modem'
uci set firewall.@zone[-1].network='Modem'
uci set firewall.@zone[-1].input='ACCEPT'
uci set firewall.@zone[-1].output='ACCEPT'
uci set firewall.@zone[-1].forward='ACCEPT'
uci set firewall.@zone[-1].masq='1'
uci add firewall forwarding
uci set firewall.@forwarding[-1].src='lan'
uci set firewall.@forwarding[-1].dest='modem'
uci commit firewall
```

On DSA devices, bind the static management interface to the actual WAN slave
port rather than binding an unverified CPU master device. Configure a gateway
only after checking the live routing table so it does not steal the PPPoE
default route.

## Tailscale subnet routing

Never write real Tailscale IPs, node names, auth keys or tailnet membership
into public documentation.

```sh
tailscale up \
  --accept-dns=false \
  --advertise-routes=<LAN_CIDR> \
  --snat-subnet-routes=false

uci set network.tailscale='interface'
uci set network.tailscale.ifname='tailscale0'
uci set network.tailscale.proto='none'
uci commit network

uci add firewall zone
uci set firewall.@zone[-1].name='tailscale'
uci set firewall.@zone[-1].network='tailscale'
uci set firewall.@zone[-1].input='ACCEPT'
uci set firewall.@zone[-1].output='ACCEPT'
uci set firewall.@zone[-1].forward='ACCEPT'
uci commit firewall

uci add firewall forwarding
uci set firewall.@forwarding[-1].src='tailscale'
uci set firewall.@forwarding[-1].dest='lan'
uci add firewall forwarding
uci set firewall.@forwarding[-1].src='lan'
uci set firewall.@forwarding[-1].dest='tailscale'
uci commit firewall
```

Remote clients must accept the subnet route, and the route must be approved in
the Tailscale control plane. Enable Tailscale SSH, MagicDNS, SNAT and similar
features according to the actual security boundary.

## Wi-Fi baseline configuration

The public repository keeps only generic parameters and never records real
SSIDs or wireless passwords.

```sh
uci set wireless.radio0.country=CN
uci set wireless.radio1.country=CN
uci set wireless.default_radio0.ssid='<WIFI_SSID>'
uci set wireless.default_radio1.ssid='<WIFI_SSID>'
uci set wireless.default_radio0.encryption='sae-mixed'
uci set wireless.default_radio1.encryption='sae-mixed'
uci set wireless.default_radio0.key='<WIFI_PASSWORD>'
uci set wireless.default_radio1.key='<WIFI_PASSWORD>'
uci commit wireless
wifi reload
```

Set `<WIFI_PASSWORD>` only on the device or in controlled secret storage; never
commit it to Git.

## Firewall principles

- Deny WAN inbound traffic by default.
- Open only the zones and forwarding rules that are explicitly required.
- Decide whether Tailscale and LAN should reach each other in both directions
  according to actual need.
- Do not turn a temporary troubleshooting firewall disable into the default.
- Public documentation describes rules without storing real asset inventories.

## Verification

Verify on the target device instead of committing full runtime output to a
public repository:

```sh
ubus call system board
ip route
uci show network
uci show firewall
tailscale status
```

Before committing logs, remove or replace public/private addresses, Tailscale
addresses and node names, MAC addresses, PPPoE accounts, SSIDs, passwords,
authentication links and auth keys.

## Information boundary

Public repository content may include hardware models, OpenWrt build methods,
generic configuration patterns, failure mechanisms and test conclusions with
no identifying attributes.

Public repository content must not include real household/office topology,
hostnames, user paths, SSIDs, remote nodes, account identifiers, credentials,
authentication URLs or runtime snapshots that locate a personal environment.
