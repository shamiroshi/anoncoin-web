import { useApi } from '../api'
import { CONSENSUS, UPSTREAM } from '../chain'
import type { ChainStatus } from '../types'

/**
 * The 88x31 button row and the odometer counter that every hand-made page of
 * the era carried along its bottom edge.
 *
 * Two deliberate departures from the period original:
 *   - the buttons are inline SVG rather than GIFs, so there is no binary asset
 *     and nothing is hotlinked;
 *   - the counter is not a fake hit count. It shows the real chain height from
 *     /api/status, so the one number on screen is honest.
 */

type ButtonSpec = {
  /** Announced as the button's accessible name. */
  label: string
  top: string
  bottom: string
  /** Left-hand colour block. */
  block: string
  blockText: string
  glyph: string
}

const BUTTONS: ButtonSpec[] = [
  {
    label: `Built on ${UPSTREAM.base}`,
    top: 'POWERED BY',
    bottom: 'ZCASHD',
    block: '#1f2a6e',
    blockText: '#ffd95c',
    glyph: 'Z',
  },
  {
    label: `Proof of work: ${CONSENSUS.algorithm}`,
    top: 'EQUIHASH',
    bottom: `${CONSENSUS.equihashN},${CONSENSUS.equihashK}`,
    block: '#115f32',
    blockText: '#ffffff',
    glyph: '#',
  },
  {
    label: 'Released under the MIT license',
    top: 'FREE SOFTWARE',
    bottom: 'MIT LICENSE',
    block: '#8a4000',
    blockText: '#ffd95c',
    glyph: '(c)',
  },
  {
    label: 'Best viewed with any browser',
    top: 'BEST VIEWED',
    bottom: 'WITH ANY BROWSER',
    block: '#15182a',
    blockText: '#e4e7f2',
    glyph: '><',
  },
]

function WebButton({ spec }: { spec: ButtonSpec }) {
  return (
    <svg
      className="webring-badge"
      viewBox="0 0 88 31"
      role="img"
      aria-label={spec.label}
      shapeRendering="crispEdges"
    >
      <rect x="0" y="0" width="88" height="31" fill="#efe8d2" />
      <rect x="0" y="0" width="26" height="31" fill={spec.block} />
      <text
        x="13"
        y="21"
        textAnchor="middle"
        fill={spec.blockText}
        fontFamily="'Lucida Console', monospace"
        fontSize="11"
        fontWeight="bold"
      >
        {spec.glyph}
      </text>
      <text
        x="30"
        y="13"
        fill="#1b1710"
        fontFamily="'Lucida Console', monospace"
        fontSize="6.5"
        fontWeight="bold"
      >
        {spec.top}
      </text>
      <text x="30" y="24" fill="#342d22" fontFamily="'Lucida Console', monospace" fontSize="6.5">
        {spec.bottom}
      </text>
      {/* Bevel: light top/left, dark bottom/right. Decorative. */}
      <path d="M0 0.5H88M0.5 0V31" stroke="#ffffff" strokeWidth="1" />
      <path d="M0 30.5H88M87.5 0V31" stroke="#9c8a65" strokeWidth="1" />
    </svg>
  )
}

/** Odometer-style readout of the live chain height. */
function ChainCounter() {
  const { result } = useApi<ChainStatus>('/api/status', 60_000)
  const height = result?.ok ? result.data.height : null

  // Zero-padded to seven columns, the way a 1990s counter widget was.
  const digits = height === null ? '-------'.split('') : String(height).padStart(7, '0').split('')

  return (
    <div className="counter">
      <span className="counter-digits" role="img" aria-label={labelFor(height)}>
        {digits.map((d, i) => (
          <span key={i} aria-hidden="true">
            {d}
          </span>
        ))}
      </span>
      <span className="counter-label" aria-hidden="true">
        {height === null ? 'Chain height \u2014 waiting for a node' : 'Blocks on the chain'}
      </span>
    </div>
  )
}

function labelFor(height: number | null) {
  return height === null
    ? 'Chain height is currently unavailable.'
    : `Chain height: ${height.toLocaleString('en-US')} blocks.`
}

export function WebButtons() {
  return (
    <>
      <div className="webring">
        {BUTTONS.map((spec) => (
          <WebButton key={spec.label} spec={spec} />
        ))}
      </div>
      <ChainCounter />
    </>
  )
}
