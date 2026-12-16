import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import {
  Heart,
  ShoppingBag,
  UserRound,
  Search,
  Package,
  LayoutGrid,
  Headphones,
  Watch,
  Camera,
  Laptop,
  PlugZap,
  Tag,
  X,
} from 'lucide-react'
import { useShop, units } from '../store'
const icons = {
  Audio: Headphones,
  Wearables: Watch,
  Cameras: Camera,
  Computing: Laptop,
  Accessories: PlugZap,
}
function SearchBox({ term }) {
  const [q, set] = useState(term)
  const nav = useNavigate()
  function go(v) {
    nav(v.trim() ? '/?q=' + encodeURIComponent(v.trim()) : '/', { replace: true })
  }
  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        go(q)
      }}
    >
      <button aria-label="Search">
        <Search size={20} />
      </button>
      <input
        aria-label="Search products"
        placeholder="Search products and categories"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {q && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            set('')
            go('')
          }}
        >
          <X size={18} />
        </button>
      )}
    </form>
  )
}
export default function Navbar() {
  const { categories, user, cart, saved } = useShop()
  const { pathname, search } = useLocation(),
    query = new URLSearchParams(search)
  const term = query.get('q') || '',
    active = pathname === '/' && !term ? query.get('category') || 'All products' : ''
  const count = units(cart)
  return (
    <header>
      <div className="wrap nav">
        <Link className="brand" to="/">
          <img src="/favicon.svg" alt="" />
          Volt
        </Link>
        <SearchBox key={pathname + term} term={term} />
        <div className="links">
          <Link to="/wishlist" aria-label="Wishlist" className="wishlink">
            <Heart />
            {saved.length > 0 && <i />}
          </Link>
          <Link to="/orders" aria-label="Orders">
            <Package />
            <span>Orders</span>
          </Link>
          <Link to={user ? '/profile' : '/login'} aria-label={user ? 'Profile' : 'Sign in'}>
            <UserRound />
            <span>{user ? user.name.split(' ')[0] : 'Sign in'}</span>
          </Link>
          <Link to="/cart" className="cartlink" aria-label={'Cart, ' + count + ' items'}>
            <ShoppingBag size={19} />
            <span>Cart</span>
            <b>{count}</b>
          </Link>
        </div>
      </div>
      <nav className="wrap cats" aria-label="Product categories">
        {['All products', ...categories, 'Deals'].map((c) => {
          const Icon = icons[c] || (c === 'Deals' ? Tag : LayoutGrid)
          return (
            <Link
              key={c}
              to={c === 'All products' ? '/' : '/?category=' + c}
              aria-current={active === c ? 'page' : undefined}
            >
              <Icon size={17} />
              {c}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
