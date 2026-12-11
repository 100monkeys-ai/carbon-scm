# Carbon SCM (`carbon-scm.com`)

Open-source home, normative specification hub, and developer portal for **Carbon SCM**, built with **Fumadocs**.

## Core Thesis

Git was built for human branches, local clones, and file-level diffs. Carbon SCM is the relational successor built for concurrent AI agents — replacing cloned repositories and merge queues with a single relational record of code, knowledge, and cryptographic intent, while rendering byte-for-byte compatible Git commits as a derived phenotype (*The commit is a call. The record is the store. Git is a phenotype.*).

## Split-Licensing Architecture

- **SEAL (`Apache 2.0`):** Cryptographic provenance format, manifest digests, and verification libraries (`Carbon-Seal`, `Carbon-Manifest`, `.carbon/perspective.json`).
- **Client SDKs, CLI & MCP Adapters (`Apache 2.0`):** Zero copyleft risk for commercial or proprietary agent stacks.
- **Carbon SCM Core Engine (`AGPLv3 + Commercial Dual-License`):** Self-hostable relational server engine guaranteed open source forever, with commercial licenses available for proprietary embedding.

## Repository Layout

- `src/app/` — Landing page (`/`), `/manifesto`, `/primitives`, `/spec`, `/protocol`, `/licensing`, `/quickstart`, and Fumadocs layout/theme.
- `src/components/` — Interactive architecture proofs (`RecordLaneCutProof`, `SplitLicenseMatrix`, `CloudBridgeBanner`).
- `content/docs/` — Fumadocs MDX pages for primitives, protocol/MCP reference, licensing, and quickstart.
- `content/spec/` — The specification collection served under `/spec`. Only `seal-verification.mdx` is committed; every other file (`index.md`, the chapters 0–11 and their parts, `meta.json`) is generated and git-ignored.
- `scripts/sync-spec.mjs` — Build-time projection (ADR-0001 D3) of the 17 `spec` pages of the `carbon-scm` workspace (`9cdb44d4-8f08-4972-9482-2f1b895ee432`) on instance `100monkeys-ai` into `content/spec/*.md`, read over MCP from `CARBON_MCP_URL` (default `https://100monkeys-ai.carbonforge.dev/api/mcp`) with the read-only `CARBON_TOKEN`. Run `npm run sync-spec` before `typecheck` or a build (locally: `carbon exec -- npm run sync-spec`, which hands it the token from the `carbon` CLI's keychain and the configured server); it exits non-zero and writes nothing if any page cannot be read.
