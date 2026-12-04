/**
 * Shield outline with an "A" cut out of it. It inherits `currentColor` from
 * its container so it stays legible on both the navy header and the cream
 * footer; squared joins and caps suit the chunky retro chrome around it.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M16 2.5 4.5 7v9.3c0 6.4 4.6 11.4 11.5 13.2 6.9-1.8 11.5-6.8 11.5-13.2V7L16 2.5Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="miter"
      />
      <path
        d="M16 10.5 11.5 22m4.5-11.5L20.5 22M13 18.5h6"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  )
}
