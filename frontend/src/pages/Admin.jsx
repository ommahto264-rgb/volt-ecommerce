import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useShop, api, money } from '../store'
import { Back, Empty } from '../components/Common'
export function Admin() {
  const { products, reload, notify } = useShop(),
    [requests, set] = useState([]),
    [err, error] = useState('')
  useEffect(() => {
    api('sellers')
      .then(set)
      .catch((e) => error(e.message))
  }, [])
  async function remove(p) {
    if (!window.confirm('Remove ' + p.title + ' from the store? Existing orders will be kept.'))
      return
    try {
      await api('createProduct/' + p.id, 'DELETE')
      await reload()
      notify('Product removed')
    } catch (e) {
      error(e.message)
    }
  }
  return (
    <>
      <Back />
      <div className="sectionhead">
        <h1>Manage store</h1>
        <Link className="btn" to="/admin/add-product">
          <Plus size={18} /> Add product
        </Link>
      </div>
      {err && <div role="alert">{err}</div>}
      <div className="panel lines inventory">
        {products.map((p) => (
          <div key={p.id} className="line">
            <div className="thumb">
              <img src={p.image} alt="" />
            </div>
            <div className="lineinfo">
              <Link to={'/products/' + p.id}>{p.title}</Link>
              <p>{p.category}</p>
            </div>
            <strong>{money(p.price)}</strong>
            <span>{p.stock} in stock</span>
            <div className="edit">
              <Link
                className="icon"
                aria-label={'Edit ' + p.title}
                to={'/admin/edit-product/' + p.id}
              >
                <Pencil size={18} />
              </Link>
              <button
                className="icon remove"
                onClick={() => remove(p)}
                aria-label={'Remove ' + p.title}
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>
      <section className="panel requests">
        <h2>Seller requests</h2>
        {!requests.length && <p>No applications yet.</p>}
        {requests.map((r) => (
          <div key={r.user_id}>
            <h3>{r.store}</h3>
            <p>
              {r.email} — {r.details}
            </p>
          </div>
        ))}
      </section>
    </>
  )
}
export function ProductForm() {
  const { products, categories, reload, notify } = useShop(),
    { id } = useParams(),
    nav = useNavigate()
  const p = products.find((p) => p.id === +id)
  const [busy, set] = useState(false),
    [err, error] = useState(''),
    [preset, pick] = useState(p ? '' : '1')
  if (id && !p) return <Empty title="Product unavailable" />
  async function submit(e) {
    e.preventDefault()
    set(true)
    error('')
    const data = new FormData(e.target)
    if (!data.get('image')?.size) data.delete('image')
    if (preset) data.set('preset', preset)
    try {
      await api('createProduct' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', data)
      await reload()
      notify(id ? 'Product updated' : 'Product added')
      nav('/admin')
    } catch (e) {
      error(e.message)
      set(false)
    }
  }
  return (
    <div className="medium">
      <Back to="/admin">Manage store</Back>
      <section className="panel">
        <h1>{id ? 'Edit' : 'Add'} product</h1>
        <form onSubmit={submit}>
          <label>
            Product name
            <input name="title" minLength={2} maxLength={80} defaultValue={p?.title} required />
          </label>
          <div className="fields">
            <label>
              Category
              <select name="category" defaultValue={p?.category}>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Stock
              <input
                name="stock"
                type="number"
                min="0"
                max="99999"
                required
                defaultValue={p?.stock ?? 10}
              />
            </label>
            <label>
              Selling price (₹)
              <input
                name="price"
                type="number"
                min="1"
                max="9999999"
                required
                defaultValue={p?.price}
              />
            </label>
            <label>
              List price (₹)
              <input
                name="mrp"
                type="number"
                min="1"
                max="9999999"
                placeholder="Defaults to selling price"
                defaultValue={p?.mrp}
              />
            </label>
          </div>
          <label>
            Description
            <textarea
              name="description"
              required
              minLength="5"
              maxLength="600"
              defaultValue={p?.description}
            />
          </label>
          <b>Choose a photo</b>
          <div className="presets">
            {(p ? [''] : [])
              .concat(Array.from({ length: 12 }, (_, i) => String(i + 1)))
              .map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-pressed={preset === n}
                  onClick={() => pick(n)}
                >
                  <img
                    alt={n ? 'Photo ' + n : 'Keep current'}
                    src={n ? '/images/' + n + '.webp' : p.image}
                  />
                </button>
              ))}
          </div>
          <label>
            Or upload a photo (JPEG, PNG or WebP, up to 1 MB)
            <input type="file" name="image" accept="image/jpeg,image/png,image/webp" />
          </label>
          {err && <div role="alert">{err}</div>}
          <button className="btn" disabled={busy}>
            {busy ? 'Saving…' : 'Save product'}
          </button>
        </form>
      </section>
    </div>
  )
}
