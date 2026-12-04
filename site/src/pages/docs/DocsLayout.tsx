import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { DOC_GROUPS, docNeighbours, docPath } from './nav'

/** Turns /docs or /docs/<slug> into the slug the nav tree uses. */
function slugFromPath(pathname: string) {
  const rest = pathname.replace(/^\/docs\/?/, '').replace(/\/$/, '')
  return rest
}

export function DocsLayout() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const slug = slugFromPath(pathname)
  const { prev, next } = docNeighbours(slug)

  useEffect(() => setOpen(false), [pathname])

  return (
    <div className="wrap docs">
      <button
        className="docs-toggle"
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        Documentation menu
      </button>

      <aside className={`docs-sidebar${open ? ' open' : ''}`}>
        <nav>
          {DOC_GROUPS.map((group) => (
            <div className="docs-nav-group" key={group.title}>
              <h4>{group.title}</h4>
              {group.pages.map((page) => (
                <NavLink
                  key={page.slug}
                  to={docPath(page.slug)}
                  end={page.slug === ''}
                  className={({ isActive }) => (isActive ? 'active' : undefined)}
                >
                  {page.title}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="docs-content">
        <Outlet />

        {(prev || next) && (
          <nav className="docs-pager">
            {prev ? (
              <Link to={docPath(prev.slug)} className="docs-pager-link">
                <span>Previous</span>
                {prev.title}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={docPath(next.slug)} className="docs-pager-link next">
                <span>Next</span>
                {next.title}
              </Link>
            )}
          </nav>
        )}
      </div>
    </div>
  )
}
