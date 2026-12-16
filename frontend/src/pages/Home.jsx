import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowLeft, ArrowDownUp, SlidersHorizontal, Zap } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { Empty } from '../components/Common'
import { useShop, money, discount } from '../store'

const features = [
  ['Sound without', 'limits.'],
  ['Move at your', 'own pace.'],
  ['Every frame', 'counts.'],
]
function Hero({ products }) {
  const [slide, set] = useState(0)
  const picks = products.filter(
    (p) => p.stock && p.id <= 3 && p.image === '/images/' + p.id + '.webp',
  )
  if (!picks.length) return null
  const at = slide % picks.length,
    p = picks[at],
    f = features[p.id - 1]
  return (
    <section className={'hero hero' + p.id} aria-label="Featured products">
      <div className="ripple" />
      <img
        className="heroimg"
        key={p.id}
        alt={p.title}
        src={p.id === 1 ? '/images/aero.webp' : p.image}
      />
      <div className="lead">
        <div className="kicker">
          <Zap size={16} fill="currentColor" /> Spotlight
        </div>
        <h1>
          {f[0]}
          <br />
          {f[1]}
        </h1>
        <p>
          {p.title} <span>for</span> <strong>{money(p.price)}</strong>
        </p>
        <Link className="btn" to={'/products/' + p.id}>
          Shop now <ArrowRight size={18} />
        </Link>
      </div>
      {picks.length > 1 && (
        <>
          <div className="dots">
            {picks.map((p, i) => (
              <button
                key={p.id}
                onClick={() => set(i)}
                aria-label={'Show ' + p.title}
                aria-pressed={at === i}
              />
            ))}
          </div>
          <div className="switch">
            <button
              className="icon"
              aria-label="Previous feature"
              onClick={() => set((at + picks.length - 1) % picks.length)}
            >
              <ArrowLeft size={18} />
            </button>
            <button
              className="icon"
              aria-label="Next feature"
              onClick={() => set((at + 1) % picks.length)}
            >
              <ArrowRight size={18} />
            </button>
          </div>
        </>
      )}
    </section>
  )
}
export default function Home({ wishlist = false }) {
  const { products, saved } = useShop(),
    [params, update] = useSearchParams()
  const [filters, setFilters] = useState(false)
  const category = params.get('category'),
    term = params.get('q')?.trim() || '',
    sort = params.get('sort') || 'featured'
  const limit = Number(params.get('limit')) || 0,
    inStock = params.has('stock')
  const all = !wishlist && !term && !category
  function param(k, v) {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    update(next, { replace: true })
  }
  const list = products.filter(
    (p) =>
      (!wishlist || saved.includes(p.id)) &&
      (!category || (category === 'Deals' ? discount(p) >= 20 : p.category === category)) &&
      (!limit || p.price <= limit) &&
      (!inStock || p.stock) &&
      [p.title, p.category, p.description].join(' ').toLowerCase().includes(term.toLowerCase()),
  )
  if (sort === 'low') list.sort((a, b) => a.price - b.price)
  if (sort === 'high') list.sort((a, b) => b.price - a.price)
  if (sort === 'new') list.reverse()
  if (sort === 'featured' && category === 'Deals')
    list.sort((a, b) => discount(b) - discount(a))
  return (
    <>
      {all && <Hero products={products} />}
      <section className="catalogue">
        <div className="sectionhead">
          <h2>
            {wishlist
              ? 'My wishlist'
              : term
                ? 'Results for “' + term + '”'
                : category === 'Deals'
                  ? 'Deals · 20% off or more'
                  : category || 'Featured products'}{' '}
            <span className="count">{list.length}</span>
          </h2>
          <div className="tools">
            <button
              className={'outline ' + (filters || inStock || limit ? 'selected' : '')}
              onClick={() => setFilters(!filters)}
              aria-expanded={filters}
            >
              <SlidersHorizontal size={16} /> Filters
            </button>
            <label className="outline">
              <ArrowDownUp size={16} />
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => param('sort', e.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
                <option value="new">Newest</option>
              </select>
            </label>
          </div>
        </div>
        {filters && (
          <div className="filters">
            <label>
              Price{' '}
              <select value={limit} onChange={(e) => param('limit', e.target.value)}>
                <option value="">Any price</option>
                {[1500, 2500, 5000, 10000, 35000].map((n) => (
                  <option key={n} value={n}>
                    Up to {money(n)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => param('stock', e.target.checked ? '1' : '')}
              />{' '}
              In stock only
            </label>
            <button
              className="under"
              onClick={() => {
                const next = new URLSearchParams(params)
                next.delete('stock')
                next.delete('limit')
                update(next)
              }}
            >
              Reset filters
            </button>
          </div>
        )}
        <div className="grid">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        {!list.length && (
          <Empty
            title={
              wishlist && !saved.length ? 'Your wishlist is empty' : 'No matching products'
            }
            text={
              wishlist && !saved.length
                ? 'Tap a heart to save a product here.'
                : 'Try another search or remove a filter.'
            }
          />
        )}
      </section>
    </>
  )
}
