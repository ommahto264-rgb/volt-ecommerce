import { useParams, Link } from 'react-router-dom'
import { useState } from 'react'
import { ArrowRight, ShoppingBag, Truck, Wallet } from 'lucide-react'
import { useShop, money } from '../store'
import { Empty, Back, Quantity, Like, Price } from '../components/Common'
import ProductCard from '../components/ProductCard'
export default function ProductDetails() {
  const { products, busy, change } = useShop(),
    { id } = useParams(),
    [n, set] = useState(1)
  const p = products.find((x) => x.id === +id)
  if (!p) return <Empty title="Product unavailable" />
  const related = products.filter((x) => x.id !== p.id && x.category === p.category)
  return (
    <>
      <Back />
      <section className="detail">
        <div className="photo">
          <img src={p.image} alt={p.title} />
          <Like id={p.id} />
        </div>
        <div className="details">
          <small>{p.category}</small>
          <h1>{p.title}</h1>
          <Price product={p} />
          {p.mrp > p.price && <strong className="green">Save {money(p.mrp - p.price)}</strong>}
          <p>{p.description}</p>
          <div className="row">
            <strong className={p.stock ? 'green' : 'bad'}>
              {p.stock ? p.stock + ' in stock' : 'Out of stock'}
            </strong>
            {p.stock > 0 && <Quantity value={n} max={p.stock} set={set} />}
          </div>
          {p.stock > 0 && (
            <div className="actions">
              <button className="btn pale" disabled={busy} onClick={() => change(p, n, true)}>
                <ShoppingBag size={18} /> Add to cart
              </button>
              <Link className="btn" to={'/checkout?buy=' + p.id + '&qty=' + n}>
                Buy now <ArrowRight size={18} />
              </Link>
            </div>
          )}
          <div className="hints">
            <span>
              <Truck /> Free delivery
            </span>
            <span>
              <Wallet /> Cash on delivery
            </span>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="catalogue">
          <h2>More in {p.category}</h2>
          <div className="grid">
            {related.map((x) => (
              <ProductCard product={x} key={x.id} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
