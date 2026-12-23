# Documentation Portal

Canonical entry point: [README.md](../README.md). This portal is the
repository-level navigation and presentation contract for the project
documentation.

## Authoritative documentation

| Area | Authoritative file | Owns |
| --- | --- | --- |
| Onboarding, flashing, build/release commands | [README.md](../README.md) | Product overview, supported channels, flashing sequence, common commands |
| Development guide | [development/guide.md](development/guide.md) | Build environment, channel contract, troubleshooting, contribution workflow |
| Runtime configuration patterns | [operations/home-router.md](operations/home-router.md) | Generic PPPoE, modem access, Tailscale subnet routing, Wi-Fi and firewall patterns |
| Device/firmware state and upgrade rules | [reference/router-state.md](reference/router-state.md) | Hardware facts, single-UBI layout, upgrade and recovery principles |
| Delivery metrics and rebuild evidence | [reference/delivery-metrics.md](reference/delivery-metrics.md) | Delivery record, required vs passed checks, Standard evidence matrix |
| Downstream patch ownership | [patches/README.md](../patches/README.md) | Patch ledger, ownership classification and removal conditions |
| Build/release entrypoints | [scripts/README.md](../scripts/README.md) | Script contracts and boundaries |

## Language contract

English is the authoritative language for repository documentation and
engineering artifacts. No translated mirrors are maintained. Owner-facing
communication may use Simplified Chinese.

## Presentation and validation contract

- Canonical entry point: [README.md](../README.md)
- Repository portal: this file (`docs/README.md`)
- Authoritative documentation: table above
- Navigation: the top-level README and every area README link here or to the
  authoritative file for that area
- Formatting check: `./scripts/check-format`
- Link check: `./scripts/check-links`
- Combined repository gate: `./scripts/repository-check`
- Commit policy: Conventional Commits with non-empty `Why:` and `How:`
  sections, enforced by `.githooks/commit-msg` and the `Commit policy` CI job

## Navigation

- [Project overview](../README.md)
- [Development guide](development/guide.md)
- [Router operations](operations/home-router.md)
- [Router firmware reference](reference/router-state.md)
- [Delivery metrics and rebuild evidence](reference/delivery-metrics.md)
- [Patch ownership ledger](../patches/README.md)
- [Script entrypoints](../scripts/README.md)
