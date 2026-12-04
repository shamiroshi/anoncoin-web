/**
 * The documentation tree. The sidebar, the overview page's index and the
 * prev/next links at the foot of every page all read this, so adding a page
 * here is the only step needed to wire it into navigation.
 */
export type DocPage = {
  slug: string
  title: string
  blurb: string
}

export type DocGroup = {
  title: string
  pages: DocPage[]
}

export const DOC_GROUPS: DocGroup[] = [
  {
    title: 'Start here',
    pages: [
      {
        slug: '',
        title: 'Overview',
        blurb: 'What Anoncoin is, what it changed from Zcash, and where to go next.',
      },
      {
        slug: 'install',
        title: 'Install',
        blurb: 'Get a node: prebuilt Linux binaries, or a build from source on any platform.',
      },
      {
        slug: 'node',
        title: 'Run a node',
        blurb: 'Configuration, the data directory, systemd, ports and firewalling.',
      },
    ],
  },
  {
    title: 'Using Anoncoin',
    pages: [
      {
        slug: 'wallet',
        title: 'Wallet',
        blurb: 'Accounts, transparent and shielded addresses, backups, sending and receiving.',
      },
      {
        slug: 'mining',
        title: 'Mining',
        blurb: 'Solo mining with the built-in solver, tuning it, and what GPU miners need.',
      },
    ],
  },
  {
    title: 'Reference',
    pages: [
      {
        slug: 'protocol',
        title: 'Protocol',
        blurb: 'Consensus rules, emission, difficulty, address formats and network identity.',
      },
      {
        slug: 'rpc',
        title: 'Node RPC',
        blurb: 'The JSON-RPC calls you will actually use, with worked examples.',
      },
      {
        slug: 'api',
        title: 'Explorer API',
        blurb: 'The public read-only HTTP API this site runs on.',
      },
    ],
  },
  {
    title: 'Help',
    pages: [
      {
        slug: 'troubleshooting',
        title: 'Troubleshooting',
        blurb: 'Errors people actually hit, and what each one means.',
      },
      {
        slug: 'glossary',
        title: 'Glossary',
        blurb: 'Plain definitions for the jargon used across these docs.',
      },
    ],
  },
]

/** Flattened reading order, used for the prev/next footer. */
export const DOC_ORDER: DocPage[] = DOC_GROUPS.flatMap((g) => g.pages)

export const docPath = (slug: string) => (slug === '' ? '/docs' : `/docs/${slug}`)

export function docNeighbours(slug: string) {
  const i = DOC_ORDER.findIndex((p) => p.slug === slug)
  return {
    prev: i > 0 ? DOC_ORDER[i - 1] : null,
    next: i >= 0 && i < DOC_ORDER.length - 1 ? DOC_ORDER[i + 1] : null,
  }
}
