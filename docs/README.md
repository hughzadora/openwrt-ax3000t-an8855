# Documentation Portal

Canonical product entry point: [README.md](../README.md).
Repository source map: [INDEX.md](../INDEX.md).

This portal owns the authoritative documentation roster, language contract and
presentation contract for the project.

## Authoritative documentation

| Area | Authoritative file | Owns |
| --- | --- | --- |
| Product overview, install, flashing, configuration, commands | [README.md](../README.md) | Compatibility warning, supported stable release channel, prerequisites, seed defaults, flashing sequence, release commands |
| Simplified Chinese README mirror | [README.zh-CN.md](../README.zh-CN.md) | Mirrors the authoritative English README with the same links, commands and semantics |
| Repository source map | [INDEX.md](../INDEX.md) | Selective map of paths, responsibilities and verification/release entry points |
| Development guide | [development/guide.md](development/guide.md) | Build environment, stable build contract, kernel modules, troubleshooting, contribution workflow |
| Runtime configuration patterns | [operations/home-router.md](operations/home-router.md) | Generic PPPoE, modem access, Tailscale subnet routing, Wi-Fi and firewall patterns |
| Device/firmware state and upgrade rules | [reference/router-state.md](reference/router-state.md) | Hardware facts, single-UBI layout, upgrade and recovery principles, log sanitization |
| Delivery metrics and evidence | [reference/delivery-metrics.md](reference/delivery-metrics.md) | Elapsed time, accepted features, retries, rework, Owner interventions, required versus passed checks, maintenance burden, Standard outcome matrix |
| Rebuild evidence matrix | [reference/rebuild-evidence.md](reference/rebuild-evidence.md) | Whole-product target structural map, baseline disposition summary, rebuild matrix and fallback recovery |
| Downstream patch ownership | [patches/README.md](../patches/README.md) | Patch ledger, ownership classification and removal conditions |
| Build/release entrypoints | [scripts/README.md](../scripts/README.md) | Script contracts and boundaries |

Each fact has one authoritative owner. The portal links to that owner rather
than duplicating contracts, configuration values or architecture details.

## Language contract

English is the authoritative language for repository documentation,
engineering artifacts and contracts. [README.zh-CN.md](../README.zh-CN.md) is
the only translated mirror and must preserve the same semantics, links and
runnable commands. Owner-facing communication may use Simplified Chinese.

## Presentation contract

- Canonical README: [README.md](../README.md)
- Language mirror: [README.zh-CN.md](../README.zh-CN.md)
- Repository index: [INDEX.md](../INDEX.md)
- Documentation portal: this file (`docs/README.md`)
- Authoritative documentation: table above
- Navigation: README, INDEX and every area README link to the portal or index
  and to the authoritative file for their area
- Formatting check: `./scripts/check-format`
- Link check: `./scripts/check-links`
- Combined local gate: `./scripts/repository-check`
- Rebuild structure check: `bun run scripts/rebuild-gate.mjs`
- PR body contract: `./scripts/pull-request-check` (`## Summary` and
  `## Validation`; no mandatory Issue reference)
- Commit policy: Conventional Commits with non-empty `Why:` and `How:` body
  sections, enforced by `.githooks/commit-msg` and the `Commit policy` CI job
- Delivery metrics: [reference/delivery-metrics.md](reference/delivery-metrics.md)

## Navigation

- [Project overview](../README.md)
- [简体中文 README](../README.zh-CN.md)
- [Repository index](../INDEX.md)
- [Development guide](development/guide.md)
- [Router operations](operations/home-router.md)
- [Router firmware reference](reference/router-state.md)
- [Delivery metrics and evidence](reference/delivery-metrics.md)
- [Rebuild evidence matrix](reference/rebuild-evidence.md)
- [Patch ownership ledger](../patches/README.md)
- [Script entrypoints](../scripts/README.md)
