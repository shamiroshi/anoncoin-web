import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <div className="wrap center" style={{ paddingTop: '4rem' }}>
      <div className="eyebrow" style={{ justifyContent: 'center' }}>
        404
      </div>
      <h1>Nothing at this address</h1>
      <p className="lede" style={{ margin: '0.8rem auto 2rem' }}>
        The page you asked for does not exist. The chain is still here, though.
      </p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <Link className="btn btn-primary" to="/">
          Home
        </Link>
        <Link className="btn btn-ghost" to="/explorer">
          Explorer
        </Link>
      </div>
    </div>
  )
}
