import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { COIN, SOURCE, UPSTREAM } from '../chain'
import { Logo } from './Logo'
import { WebButtons } from './WebButtons'

const NAV = [
  { to: '/explorer', label: 'Explorer' },
  { to: '/mining', label: 'Mining' },
  { to: '/downloads', label: 'Downloads' },
  { to: '/docs', label: 'Docs' },
  { to: '/network', label: 'Network' },
  { to: '/faq', label: 'FAQ' },
]

export function Layout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    setOpen(false)
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="wrap">
          <Link to="/" className="brand">
            <Logo className="brand-mark" />
            {COIN.name}
            <span className="brand-ticker">{COIN.ticker}</span>
          </Link>

          <span className="header-note">forked from {UPSTREAM.base}</span>

          <button
            className="nav-toggle"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Toggle navigation"
          >
            Menu
          </button>

          <nav className={`nav${open ? ' open' : ''}`}>
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => (isActive ? 'active' : undefined)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="page" id="main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-grid">
            <div>
              <Link to="/" className="brand" style={{ marginBottom: '0.7rem' }}>
                <Logo className="brand-mark" />
                {COIN.name}
              </Link>
              <p style={{ fontSize: '0.88rem', maxWidth: '34ch', marginBottom: 0 }}>
                A shielded, GPU-mineable proof-of-work chain. No founders reward, no funding
                streams, no dev tax.
              </p>
            </div>
            <div>
              <h4>Use</h4>
              <div className="footer-links">
                <Link to="/explorer">Block explorer</Link>
                <Link to="/downloads">Download node</Link>
                <Link to="/mining">Start mining</Link>
              </div>
            </div>
            <div>
              <h4>Learn</h4>
              <div className="footer-links">
                <Link to="/docs">Documentation</Link>
                <Link to="/docs/protocol">Protocol</Link>
                <Link to="/network">Network parameters</Link>
                <Link to="/faq">FAQ</Link>
              </div>
            </div>
            <div>
              <h4>Build</h4>
              <div className="footer-links">
                <a href={SOURCE.node} target="_blank" rel="noreferrer">
                  Source on GitHub
                </a>
                <Link to="/docs/install">Build from source</Link>
                <Link to="/docs/rpc">Node RPC</Link>
                <Link to="/docs/api">Explorer API</Link>
              </div>
            </div>
          </div>

          <WebButtons />

          <div className="footer-bottom">
            <span>
              {COIN.name} is free software derived from zcashd, released under the MIT license.
            </span>
            <span>No warranty. Mine and run at your own risk.</span>
            <span className="footer-disclaimer">
              An independent project. Not affiliated with, endorsed by, or connected to the Zcash
              project, the Electric Coin Company, or the Dogecoin project.
            </span>
          </div>
        </div>
      </footer>
    </>
  )
}
