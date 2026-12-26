export const ECOSYSTEM_LINKS = {
  carbonScmSite: 'https://carbon-scm.com',
  carbonForgeCloud: 'https://carbonforge.dev',
  aegisDocs: 'https://docs.100monkeys.ai',
  zaruSite: 'https://myzaru.com',
  specWorkspaceIndex: 'https://100monkeys-ai.carbonforge.dev/carbon-scm/p/spec',
} as const;

/** The public Carbon workspace this site, the CLI and the specification are developed in. */
export const RECORD_LINKS = {
  home: 'https://100monkeys-ai.carbonforge.dev/carbon-scm/p/home',
  adrs: 'https://100monkeys-ai.carbonforge.dev/carbon-scm/p/adrs/readme',
  cliTree: 'https://100monkeys-ai.carbonforge.dev/carbon-scm/files/repos/carbon-cli',
  siteTree: 'https://100monkeys-ai.carbonforge.dev/carbon-scm/files/repos/carbon-scm-site',
  spec: 'https://100monkeys-ai.carbonforge.dev/carbon-scm/p/spec',
} as const;

export interface CorePrimitive {
  slug: string;
  title: string;
  subtitle: string;
  replaces: string;
  description: string;
  keyMcpTools: string[];
}

export const CORE_PRIMITIVES: CorePrimitive[] = [
  {
    slug: 'record',
    title: 'The Record, Not a Repository',
    subtitle: 'trees.* · pages.* · atoms.* · blobs.*',
    replaces: 'git clone',
    description:
      'Code trees, content-addressed blobs, ADRs, documentation and symbol graphs live in one relational, transactional record. Agents read and patch it through calls; nobody clones.',
    keyMcpTools: ['trees.get', 'trees.apply_patch', 'trees.grep', 'symbols.search'],
  },
  {
    slug: 'lanes',
    title: 'Lanes, Not Branches',
    subtitle: 'lanes.*',
    replaces: 'git branch + merge queue',
    description:
      'Live patch overlays composed fresh against the current trunk on every read. No forked trees, no drift, and a conflict fails closed before landing instead of becoming a merge.',
    keyMcpTools: ['lanes.create', 'lanes.conflicts', 'lanes.approve', 'lanes.land'],
  },
  {
    slug: 'cuts',
    title: 'Cuts, Not Tags',
    subtitle: 'snapshots.* · cuts.*',
    replaces: 'git tag',
    description:
      'Atomic, sealed snapshots of a whole workspace — trunk plus every open lane — at one instant. Every downstream consumer materializes the same hashes from a cut.',
    keyMcpTools: ['snapshots.prepare', 'snapshots.approve', 'snapshots.cut', 'snapshots.materialize', 'cuts.notes', 'snapshots.revert'],
  },
  {
    slug: 'git-phenotype',
    title: 'Git as a Phenotype',
    subtitle: 'archives.*',
    replaces: 'git push',
    description:
      'Git objects are rendered from the record byte-for-byte deterministically, with Carbon-Seal and Carbon-Manifest trailers, and pushed to GitHub or GitLab when a cut is made.',
    keyMcpTools: ['archives.render', 'archives.verify', 'archives.push', 'archives.deploy_status'],
  },
];

export interface LicensingTier {
  id: string;
  layer: string;
  license: string;
  components: string;
  summary: string;
  guarantees: string[];
}

export const SPLIT_LICENSING_TIERS: LicensingTier[] = [
  {
    id: 'specification',
    layer: 'Specification',
    license: 'CC BY 4.0 + Apache 2.0 + Patent Licence',
    components: 'Normative specification chapters 0–13 · test vectors',
    summary: 'An open specification: the text under CC BY 4.0, its code samples and test vectors under Apache 2.0, and a royalty-free patent licence to implement it.',
    guarantees: [
      'Anyone may implement it, royalty-free',
      'Patent licence with defensive termination',
      'No trademark rights beyond truthfully describing an implementation',
    ],
  },
  {
    id: 'seal',
    layer: 'Provenance format',
    license: 'Apache 2.0',
    components: 'SEAL · Carbon-Seal · Carbon-Manifest · .carbon/perspective.json',
    summary: 'The seal format, manifest digests and verification libraries, so any CI runner or security tool can verify provenance.',
    guarantees: ['Explicit patent grant', 'Offline verification', 'No copyleft obligations'],
  },
  {
    id: 'clients',
    layer: 'Clients & adapters',
    license: 'Apache 2.0',
    components: 'SDKs · CLI · MCP adapters',
    summary: 'Embed Carbon SCM clients in any open-source or proprietary agent stack.',
    guarantees: ['Zero copyleft risk', 'Commercial use permitted', 'Patent protection'],
  },
  {
    id: 'core',
    layer: 'Core engine',
    license: 'AGPLv3 + Commercial',
    components: 'Relational engine · lane composer · cut engine · Git archive renderer',
    summary: 'The server engine is not yet published. When it is, its licence is AGPLv3, with commercial licences for proprietary embedding; until then Carbon Forge runs it.',
    guarantees: ['Not yet published', 'AGPLv3 when published', 'Commercial dual-license'],
  },
];
