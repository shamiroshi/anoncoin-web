// Throwaway WCAG contrast checker used while choosing the retro palette.
const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const lum = (hex) => {
  const h = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const PAIRS = [
  // [label, fg, bg, needs]
  ['body text --text on --surface', '#1b1710', '#fbf7e8', 4.5],
  ['paragraph --text-dim on --surface', '#342d22', '#fbf7e8', 4.5],
  ['meta --text-mute on --surface', '#5a5143', '#fbf7e8', 4.5],
  ['link on --surface', '#0b35b8', '#fbf7e8', 4.5],
  ['link visited on --surface', '#6b1f9c', '#fbf7e8', 4.5],
  ['accent --gold on --surface', '#8a4000', '#fbf7e8', 4.5],
  ['--mint on --surface', '#115f32', '#fbf7e8', 4.5],
  ['--rose on --surface', '#991420', '#fbf7e8', 4.5],

  ['body text --text on --surface-2', '#1b1710', '#efe8d2', 4.5],
  ['meta --text-mute on --surface-2', '#5a5143', '#efe8d2', 4.5],
  ['link on --surface-2', '#0b35b8', '#efe8d2', 4.5],
  ['accent --gold on --surface-2', '#8a4000', '#efe8d2', 4.5],
  ['--mint on --surface-2', '#115f32', '#efe8d2', 4.5],
  ['--rose on --surface-2', '#991420', '#efe8d2', 4.5],

  ['header text on header navy', '#ffffff', '#1f2a6e', 4.5],
  ['header accent on header navy', '#ffd95c', '#1f2a6e', 4.5],
  ['header link idle on header navy', '#e8ecff', '#1f2a6e', 4.5],
  ['nav active on nav active bg', '#1b1710', '#ffd95c', 4.5],

  ['code text on code bg', '#e4e7f2', '#15182a', 4.5],
  ['code keyword on code bg', '#ffcf6b', '#15182a', 4.5],
  ['code comment on code bg', '#9aa4c4', '#15182a', 4.5],
  ['code title on code head', '#e4e7f2', '#272c45', 4.5],

  ['btn-primary label on btn-primary bg', '#1b1710', '#ffd95c', 4.5],
  ['btn-ghost label on btn-ghost bg', '#1b1710', '#efe8d2', 4.5],

  ['footer text on footer bg', '#342d22', '#efe8d2', 4.5],
  ['footer link on footer bg', '#0b35b8', '#efe8d2', 4.5],

  // Non-text: the cream column must read as a distinct panel on the tiled backdrop.
  ['column --surface vs tiled backdrop', '#fbf7e8', '#39407f', 3.0],
]

let bad = 0
for (const [label, fg, bg, needs] of PAIRS) {
  const r = ratio(fg, bg)
  const ok = r >= needs
  if (!ok) bad++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${r.toFixed(2)}:1  (needs ${needs})  ${label}  ${fg} on ${bg}`)
}
console.log(bad === 0 ? '\nAll pairs pass.' : `\n${bad} pair(s) FAIL.`)
