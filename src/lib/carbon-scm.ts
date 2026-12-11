---
title: Carbon SCM — Relational Source Control for Concurrent Agents
description: Replace local clones and merge queues with a single relational record of code, knowledge, and cryptographic intent — rendering compatible Git commits as a phenotype.
---

# Git was built for human branches. Carbon SCM is built for a thousand concurrent agents.

Replace cloned repositories, stale forks, and serialized merge queues with a single relational record of code, knowledge, and cryptographic intent — while rendering byte-for-byte compatible Git commits for your existing CI/CD.

- **Read the Specification:** `/spec`
- **Self-Host Core (AGPLv3):** `/quickstart`
- **Managed Enterprise Cloud:** [Carbon Forge](https://carbonforge.dev)

## Four Primitives. One Holographic Substrate.

1. **The Record, Not a Repository:** Code trees, blobs, pages, atoms, and AST/semantic graphs live together in one relational database. Agents read and patch via MCP/API calls with zero `git clone` overhead.
2. **Lanes, Not Branches:** Live patch overlays composed fresh on every read over trunk — eliminating merge conflicts, stale forks, and global locks across thousands of concurrent agents.
3. **Cuts, Not Tags:** Atomic, cryptographically sealed snapshots (`nn-snap/2`) of an entire workspace — trunk plus active lanes — at a single instant.
4. **Git as a Phenotype:** Byte-for-byte deterministic Git objects and trailers (`Carbon-Seal`, `Carbon-Manifest`, `Carbon-Changeset`, `Carbon-Tree-Revision`) pushed to GitHub or GitLab with zero CI/CD changes.

## Split-Licensing Architecture

- **SEAL (`Apache 2.0`):** Provenance format, manifest digests, and verification libraries (`Carbon-Seal`, `Carbon-Manifest`, `.carbon/perspective.json`).
- **Client SDKs, CLI & MCP Adapters (`Apache 2.0`):** Zero copyleft risk for commercial or proprietary agent stacks.
- **Carbon SCM Core Engine (`AGPLv3 + Commercial Dual-License`):** Self-hostable relational server engine open source forever, with commercial licenses for proprietary embedding.

*Open source forever. Built to outlive any vendor—including us.*
