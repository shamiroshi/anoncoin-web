import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiGet } from '../api'
import type { SearchResult } from '../types'

export function SearchBar() {
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const navigate = useNavigate()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return

    setBusy(true)
    setMessage(null)
    const res = await apiGet<SearchResult>(`/api/search?q=${encodeURIComponent(q)}`)
    setBusy(false)

    if (!res.ok) {
      setMessage(
        res.status === 'unconfigured'
          ? 'Search needs a live node. The network has not launched yet.'
          : res.message,
      )
      return
    }

    const hit = res.data
    switch (hit.kind) {
      case 'block':
        navigate(`/explorer/block/${hit.target}`)
        break
      case 'tx':
        navigate(`/explorer/tx/${hit.target}`)
        break
      case 'address':
        navigate(`/explorer/address/${hit.target}`)
        break
      default:
        setMessage(hit.message)
    }
  }

  return (
    <div>
      <form className="search" onSubmit={submit}>
        <input
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by block height, block hash, txid, or transparent address"
          spellCheck={false}
          autoComplete="off"
        />
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? 'Searching' : 'Search'}
        </button>
      </form>
      {message && (
        <p className="muted" style={{ fontSize: '0.86rem', margin: '0.6rem 0 0' }}>
          {message}
        </p>
      )}
    </div>
  )
}
