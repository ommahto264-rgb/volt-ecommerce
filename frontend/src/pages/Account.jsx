import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, LogOut, UserRound, Store, Package, Heart } from 'lucide-react'
import { api, useShop } from '../store'
import { Back, Empty } from '../components/Common'
export function Auth({ signup = false }) {
  const { demo, signin } = useShop(),
    { state } = useLocation(),
    [busy, set] = useState(false),
    [err, error] = useState('')
  async function send(body) {
    error('')
    set(true)
    try {
      await signin(await api('auth/' + (signup ? 'signup' : 'login'), 'POST', body))
    } catch (e) {
      error(e.message)
    } finally {
      set(false)
    }
  }
  return (
    <div className="narrow">
      <Back />
      <div className="panel">
        <h1>{signup ? 'Create account' : 'Sign in'}</h1>
        <p>
          {state?.from?.includes('checkout')
            ? 'Sign in to finish your order.'
            : 'Manage your cart, wishlist and orders.'}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            send(Object.fromEntries(new FormData(e.target)))
          }}
        >
          {signup && (
            <>
              <label>
                Full name
                <input required name="name" autoComplete="name" minLength={2} maxLength={60} />
              </label>
              <label>
                Mobile number (optional)
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  pattern="[6-9][0-9]{9}"
                  placeholder="10 digits"
                />
              </label>
            </>
          )}
          <label>
            Email address
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              autoComplete={signup ? 'new-password' : 'current-password'}
              name="password"
              minLength={8}
              placeholder={signup ? 'At least 8 characters' : ''}
            />
          </label>
          {err && <div role="alert">{err}</div>}
          <button className="btn" disabled={busy}>
            {signup ? 'Create account' : 'Sign in'} <ArrowRight size={18} />
          </button>
        </form>
        <p>
          {signup ? 'Already registered?' : 'New to Volt?'}{' '}
          <Link className="under" state={state} to={signup ? '/login' : '/signup'}>
            {signup ? 'Sign in' : 'Create account'}
          </Link>
        </p>
        {demo && !signup && (
          <div className="demo">
            <b>Class demo</b>
            <div className="actions">
              {['shopper', 'admin'].map((role) => (
                <button
                  key={role}
                  disabled={busy}
                  className="outline"
                  onClick={() => send({ email: role + '@volt.test', password: 'VoltDemo26!' })}
                >
                  {role === 'admin' ? <Store size={17} /> : <UserRound size={17} />}{' '}
                  {role === 'admin' ? 'Admin' : 'Shopper'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
export function Account() {
  const { user, logout } = useShop()
  return (
    <div className="narrow">
      <Back />
      <section className="panel">
        <small>My account</small>
        <h1>{user.name}</h1>
        <p>
          {user.email}
          <br />
          {user.phone}
        </p>
        <div className="stack">
          <Link className="outline" to="/orders">
            <Package /> My orders
          </Link>
          <Link className="outline" to="/wishlist">
            <Heart /> My wishlist
          </Link>
          {user.role === 'admin' ? (
            <Link className="outline" to="/admin">
              <Store /> Manage store
            </Link>
          ) : (
            <Link className="outline" to="/become-seller">
              <Store /> Sell on Volt
            </Link>
          )}
          <button className="btn" onClick={logout}>
            <LogOut size={18} /> Sign out
          </button>
        </div>
      </section>
    </div>
  )
}
export function Seller() {
  const [ok, set] = useState(false),
    [err, error] = useState('')
  async function submit(e) {
    e.preventDefault()
    try {
      await api('sellers', 'POST', Object.fromEntries(new FormData(e.target)))
      set(true)
    } catch (e) {
      error(e.message)
    }
  }
  return ok ? (
    <Empty title="Request received" text="Your application is available to the store admin." />
  ) : (
    <div className="narrow">
      <Back />
      <section className="panel">
        <h1>Sell on Volt</h1>
        <p>Send a request to the store admin. A new request replaces your previous one.</p>
        <form onSubmit={submit}>
          <label>
            Store name
            <input name="store" minLength={2} required />
          </label>
          <label>
            What would you sell?
            <textarea name="details" minLength={5} maxLength={500} required />
          </label>
          {err && <div role="alert">{err}</div>}
          <button className="btn">Send request</button>
        </form>
      </section>
    </div>
  )
}
