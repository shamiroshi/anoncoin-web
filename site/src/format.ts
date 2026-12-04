export const num = (value: number, digits = 0) =>
  value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })

/** 4_204_800_000 -> "4.2B" */
export function compact(value: number) {
  return value.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 })
}

export function bytes(value: number) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let v = value
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${units[i]}`
}

/** Solutions per second, the Equihash-native rate unit. */
export function solps(value: number) {
  const units = ['Sol/s', 'kSol/s', 'MSol/s', 'GSol/s', 'TSol/s']
  let v = value
  let i = 0
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000
    i++
  }
  return `${v.toFixed(v < 10 ? 2 : 1)} ${units[i]}`
}

export function truncate(hash: string, lead = 10, tail = 8) {
  if (hash.length <= lead + tail + 1) return hash
  return `${hash.slice(0, lead)}\u2026${hash.slice(-tail)}`
}

export function timeAgo(unixSeconds: number) {
  const diff = Math.max(0, Math.floor(Date.now() / 1000 - unixSeconds))
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export function fullTime(unixSeconds: number) {
  return new Date(unixSeconds * 1000).toISOString().replace('T', ' ').replace('.000Z', ' UTC')
}

/** Format a duration given in seconds as "2 min 30 s" style text. */
export function duration(seconds: number) {
  if (seconds < 60) return `${seconds} s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s === 0 ? `${m} min` : `${m} min ${s} s`
}
