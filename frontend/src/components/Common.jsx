import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Heart, Minus, Plus, PackageOpen } from 'lucide-react'
import { useShop, money, discount } from '../store'
export function Empty({ title, text, children }) {
  return (
    <section className="empty">
      <PackageOpen size={48} strokeWidth={1.4} />
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {children || (
        <Link className="btn" to="/">
          Browse products <ArrowRight />
        </Link>
      )}
    </section>
  )
}
export function Back({ to = '/', children = 'Store' }) {
  return (
    <Link className="back" to={to}>
      <ArrowLeft size={17} />
      {children}
    </Link>
  )
}
export function Like({ id }) {
  const { favorite, saved } = useShop(),
    on = saved.includes(id)
  return (
    <button
      className="like icon"
      onClick={() => favorite(id)}
      aria-label={on ? 'Remove from wishlist' : 'Save to wishlist'}
      aria-pressed={on}
    >
      <Heart size={19} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Price({ product: p }) {
  return (
    <div className="price">
      <b>{money(p.price)}</b>
      {discount(p) > 0 && <del>{money(p.mrp)}</del>}
    </div>
  )
}
export function Quantity({ value, max, set, disabled }) {
  return (
    <div className="qty">
      <button
        type="button"
        disabled={disabled || value <= 1}
        onClick={() => set(value - 1)}
        aria-label="Decrease quantity"
      >
        <Minus size={16} />
      </button>
      <b>{value}</b>
      <button
        type="button"
        disabled={disabled || value >= Math.min(max, 99)}
        onClick={() => set(value + 1)}
        aria-label="Increase quantity"
      >
        <Plus size={16} />
      </button>
    </div>
  )
}
