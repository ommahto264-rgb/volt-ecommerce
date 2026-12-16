import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Like, Price } from './Common'
import { useShop, discount } from '../store'
export default function ProductCard({ product: p }) {
  const { change, busy } = useShop()
  const url = '/products/' + p.id
  return (
    <article className="card">
      <div className="photo">
        <Link to={url} tabIndex={-1}>
          <img src={p.image} alt={p.title} />
        </Link>
        {(!p.stock || discount(p) > 0) && (
          <span className="badge">{p.stock ? discount(p) + '% off' : 'Sold out'}</span>
        )}
        <Like id={p.id} />
      </div>
      <div className="caption">
        <small>{p.category}</small>
        <h3>
          <Link to={url}>{p.title}</Link>
        </h3>
        <div className="row">
          <Price product={p} />
          <button
            className="icon add"
            disabled={!p.stock || busy}
            aria-label={'Add ' + p.title + ' to cart'}
            title="Add to cart"
            onClick={() => change(p, 1, true)}
          >
            <Plus size={21} />
          </button>
        </div>
      </div>
    </article>
  )
}
