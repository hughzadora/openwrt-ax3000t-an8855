# Agent Instructions

## Product

This repository builds and releases reproducible OpenWrt firmware for the Xiaomi AX3000T AN8855 hardware variant.

It owns firmware build inputs, downstream AN8855 patches, build/release workflows, generic flashing/recovery guidance, and hardware-specific technical conclusions. Real household/office network topology and runtime device state belong to the private Homelab repository, not here.

## Architecture

- One repository control branch selects the OpenWrt stable release channel (`v25.12.7`).
- `scripts/build-firmware` is the repository-native build entry point.
- `scripts/publish-release` publishes locally built firmware as an immutable GitHub Release; automatic Actions firmware builds are retired.
- `patches/README.md` is the ownership/removal ledger for downstream patches.
- Build trees and generated outputs live under ignored local state; they are not repository truth.
- A GitHub Release proves built artifacts, not physical flash acceptance.

Global Agent governance comes from Agent Charter. Workstation tooling comes from Workstations. Do not recreate either layer here.

The pinned Rill Standard package and its consumer-native enforcement are recorded in [`standard-evidence.json`](standard-evidence.json); the public delivery evidence and limitations are in [`docs/reference/delivery-metrics.md`](docs/reference/delivery-metrics.md). Repository navigation starts at [`INDEX.md`](INDEX.md).

## Working rules

- Inspect the relevant build script, patch ledger, workflows, and current upstream evidence before non-trivial changes.
- Verify a reported failure before modifying patches or build behavior; prefer the smallest bounded fix with an explicit removal condition.
- Prefer upstream OpenWrt behavior and mechanisms. Downstream patches exist only for demonstrated gaps.
- Never put real SSIDs, passwords, PPPoE credentials, Tailscale identities/IPs, private hostnames, local user paths, tokens, keys, or private network inventory in this public repository.
- Keep real runtime/router state in Homelab. Public documentation may contain only generic configuration patterns and hardware/firmware facts safe for publication.
- Do not add a generic repository standard, cross-repository canon, custom control plane, second build framework, or mandatory documentation taxonomy.
- Preserve one control branch and the OpenWrt stable release channel unless a new Architect decision changes that model.
- Repository mutations use isolated Git task state and durable branch/commit/PR evidence under the global Agent Charter contract.

## Validation

Install the pinned repository governance tools, then run the repository-native validation:

```sh
bun install --frozen-lockfile
./scripts/repository-check
```

`bun install --frozen-lockfile` installs dependencies from the checked-in `bun.lock` with Bun 1.5.0; firmware builds use no JavaScript dependencies.

It covers required files, shell syntax, SHA-pinned external Actions, tracked
build output, formatting (`scripts/check-format`) and relative Markdown links
(`scripts/check-links`). Commits follow Conventional Commits with non-empty
`Why:` and `How:` sections; enable the native hook with
`git config core.hooksPath .githooks`, and CI enforces the same policy.

For rebuild changes, run the rebuild structure gate against a committed candidate
(the gate compares Git trees, not uncommitted working files):

```sh
bun run scripts/rebuild-gate.mjs
```

Run the standard evidence tests with `bun run test:standard`; then run
`./scripts/repository-check` and the appropriate draft/acceptance evidence gate.

For build-affecting changes, also prove the stable preparation path:

```sh
./scripts/build-firmware --channel stable --prepare-only
```

Preparation requires network access to fetch the pinned upstream feeds and the
TurboACC setup source. Run `./scripts/build-firmware --channel stable --prepare-only`
for build-affecting changes; full firmware builds remain separate evidence.

Full firmware builds are expensive. Run them detached (background or another durable execution surface) rather than blocking an interactive session, and report the resulting artifacts, checksums, and build manifests as evidence.

Do not claim a firmware release is physically accepted until the applicable real-device flash/recovery checks have been performed.
