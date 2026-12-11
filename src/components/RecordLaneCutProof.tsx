---
title: Core Primitives
description: The Record, Lanes, Cuts, and Git as a Phenotype.
---

# Core Primitives

- **The Record (`trees.*`, `pages.*`, `atoms.*`):** Relational source-of-truth store with selective projection lenses.
- **Lanes (`lanes.*`):** Live patch overlays composed over trunk on read with conflict reporting (`lanes.conflicts`) and governance rules (`.landing-rules`, `lanes.approve`, `lanes.land`).
- **Cuts (`snapshots.*`, `cuts.*`):** Immutable, cryptographically sealed workspace snapshots (`nn-snap/2`) with release notes (`cuts.notes`) and forward-only reverts (`snapshots.revert`).
- **Git as a Phenotype (`archives.*`):** Deterministic SHA-1 Git object rendering, trailers, and fast-forward pushes (`archives.push`).
