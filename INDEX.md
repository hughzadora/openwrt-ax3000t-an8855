# Repository Index

Use this map to find the owner of a responsibility and the right next step.
The product entry point is [README.md](README.md); the documentation portal is
[docs/README.md](docs/README.md).

## Product and documentation

| Path | Responsibility | When to use |
| --- | --- | --- |
| [README.md](README.md) | Authoritative product overview, compatibility warning, installation, flashing, configuration contract, commands | Evaluate, install, flash or operate the firmware |
| [README.zh-CN.md](README.zh-CN.md) | Simplified Chinese mirror of the authoritative README | Read the product overview in Chinese |
| [docs/README.md](docs/README.md) | Documentation portal; authoritative owners, language contract, presentation contract | Find the owning document or check navigation rules |
| [docs/development/guide.md](docs/development/guide.md) | Build environment, stable build contract, kernel modules, troubleshooting, contribution workflow | Build, customize or debug the firmware |
| [docs/operations/home-router.md](docs/operations/home-router.md) | Generic PPPoE, modem access, Tailscale subnet routing, Wi-Fi and firewall patterns | Plan generic router configuration (no private state) |
| [docs/reference/router-state.md](docs/reference/router-state.md) | Hardware facts, single-UBI layout, upgrade and recovery principles | Verify board/layout compatibility or recovery rules |
| [docs/reference/delivery-metrics.md](docs/reference/delivery-metrics.md) | Delivery metrics, release evidence and Engineering Standard outcome matrix | Inspect delivery process health and outcome evidence |
| [docs/reference/rebuild-evidence.md](docs/reference/rebuild-evidence.md) | Whole-product rebuild structural map, baseline dispositions, rebuild matrix and fallback recovery | Inspect or reproduce the v0.1.42 rebuild gate |

## Build inputs and configuration authorities

| Path | Responsibility | When to use |
| --- | --- | --- |
| [scripts/build-firmware](scripts/build-firmware) | Single build entrypoint: resolve stable tag SHA, prepare patches/feeds/TurboACC/defconfig, compile, validate, record | Build or validate the firmware contract |
| [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh) | Authoritative `.config` seed: target, compression, curated packages, optional OpenClash, TurboACC/MaoFan/Tailscale/ttyd/UPnP, USTC stable APK mirror | Change the baked-in package or mirror configuration |
| [scripts/inject-firstboot-defaults.sh](scripts/inject-firstboot-defaults.sh) | Authoritative first-boot `uci-defaults`: LAN IP, open Wi-Fi setup APs, MaoFan default theme, and ttyd/UPnP disabled until credentials are configured | Change first-boot device defaults |
| [scripts/publish-release](scripts/publish-release) | Publish locally built stable artifacts as an immutable GitHub Release | Release verified local build outputs |
| [scripts/check-image-size.sh](scripts/check-image-size.sh) | Enforce the 26 MiB initramfs FIT limit and print the flashing manifest | Check or tune image size |
| [scripts/README.md](scripts/README.md) | Script contracts and boundaries | Find the right entrypoint |

## Downstream patches

| Path | Responsibility | When to use |
| --- | --- | --- |
| [patches/README.md](patches/README.md) | Patch ownership/removal ledger and classification | Decide whether a delta is still required downstream |
| [patches/VERIFIED_COMMIT](patches/VERIFIED_COMMIT) | Static recovery lock for OpenWrt stable release | Pin or advance the upstream baseline |
| `patches/common/mt7981b-xiaomi-mi-router-ax3000t-an8855.dts` | Shared single-UBI device tree | Change partition layout |
| `patches/stable/0001-add-an8855-target.patch` | Stable board target, upgrade and network rules | Change the AN8855 target definition |

## Verification and release

| Path | Responsibility | When to use |
| --- | --- | --- |
| [scripts/repository-check](scripts/repository-check) | Combined local gate: required files, shell/JavaScript/Python syntax, JSON parsing, executable bits, SHA-pinned Actions, format, links | Validate any change before commit |
| [scripts/check-format](scripts/check-format) | Python 3.8+ tracked text formatting check | Diagnose formatting failures |
| [scripts/check-links](scripts/check-links) | Python 3.8+ relative Markdown link/anchor check | Diagnose link failures |
| [commitlint.config.mjs](commitlint.config.mjs) | Directly imports `commitlintConfig` from the pinned Rill Standard package | Inspect the distributed commit policy |
| [package.json](package.json) and [bun.lock](bun.lock) | Pin `@rill/standard@0.1.42` and commitlint CLI dependencies with Bun | Reproduce repository governance tools with Bun |
| [standard-evidence.json](standard-evidence.json) | Complete 17-outcome Standard map, implementation and evidence | Inspect current gate status |
| [rebuild-evidence.json](rebuild-evidence.json) | Authoritative whole-product baseline dispositions for the v0.1.42 rebuild gate | Change approved rebuild scope or retention |
| [scripts/rebuild-gate.mjs](scripts/rebuild-gate.mjs) | Generates native Git baseline/candidate snapshots and calls `checkRebuildGate` | Verify rebuild structure on the exact candidate |
| [scripts/rebuild-gate.test.mjs](scripts/rebuild-gate.test.mjs) | Positive and negative rebuild gate tests | Prove the structural gate detects broken inventories |
| [scripts/standard-evidence-check.mjs](scripts/standard-evidence-check.mjs) | Calls Standard `checkDeliveryGate` for draft or acceptance | Validate delivery evidence |
| [scripts/standard-acceptance.mjs](scripts/standard-acceptance.mjs) | Reads current PR head and exact-head GitHub approval before strict acceptance | Diagnose PR acceptance status |
| [scripts/commit-policy-check](scripts/commit-policy-check) | Runs the same Standard-backed commit policy on a revision range | Validate PR/push commit ranges |
| [scripts/pull-request-check](scripts/pull-request-check) | PR body contract (`## Summary` and `## Validation`) | Diagnose a PR contract failure |
| [.githooks/commit-msg](.githooks/commit-msg) | Native Git commit-msg hook | Enforce commit policy locally |
| [.github/workflows/ci.yml](.github/workflows/ci.yml) | Hosted repository gates and commit-policy job | Inspect hosted verification |
| [.github/workflows/pull-request.yml](.github/workflows/pull-request.yml) | Hosted PR body contract and project validation | Inspect hosted PR checks |

## Agent instructions

| Path | Responsibility | When to use |
| --- | --- | --- |
| [AGENTS.md](AGENTS.md) | Repository-wide product/architecture boundaries and working rules | Before agent work in this repository |

## Security and recovery

| Path | Responsibility | When to use |
| --- | --- | --- |
| [docs/reference/router-state.md](docs/reference/router-state.md) | Single-UBI upgrade rules, stock recovery principles, public-log sanitization | Recover a device or prepare logs for publication |
| [README.md](README.md) | Hardware compatibility warning and flashing sequence | Before any firmware write |
