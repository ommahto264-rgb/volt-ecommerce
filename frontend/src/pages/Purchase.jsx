import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { ArrowRight, Trash2, CheckCircle, Wallet } from 'lucide-react'
import { api, useShop, amount, money, units } from '../store'
import { Back, Quantity, Empty } from '../components/Common'
function Line({ item: i, edit }) {
  const { change, busy } = useShop()
  return (
    <div className="line">
      <div className="thumb">
        <img src={i.image} alt="" />
      </div>
      <div className="lineinfo">
        {edit && i.active ? (
          <Link to={'/products/' + i.product_id}>{i.title}</Link>
        ) : (
          <b>{i.title}</b>
        )}
        <p>
          {money(i.price)} {edit ? 'each' : ' × ' + i.quantity}
        </p>
        {edit && i.quantity > i.stock && (
          <span className="bad">
            {i.stock ? 'Only ' + i.stock + ' left.' : 'Unavailable. Remove this item.'}
          </span>
        )}
      </div>
      {edit && (
        <div className="edit">
          {i.stock > 0 && (
            <Quantity
              disabled={busy}
              value={i.quantity}
              max={i.stock}
              set={(n) => change(i, Math.min(i.stock, n))}
            />
          )}
          <button
            className="icon remove"
            disabled={busy}
            aria-label={'Remove ' + i.title}
            onClick={() => change(i, 0)}
          >
            <Trash2 size={18} />
          </button>
        </div>
      )}
      <strong>{money(i.price * i.quantity)}</strong>
    </div>
  )
}
function Summary({ items, children }) {
  const total = amount(items),
    list = items.reduce((n, i) => n + i.mrp * i.quantity, 0)
  return (
    <aside className="panel summary">
      <h2>Order summary</h2>
      <div className="row">
        <span>
          Subtotal ({units(items)} {units(items) === 1 ? 'item' : 'items'})
        </span>
        <b>{money(list)}</b>
      </div>
      <div className="row green">
        <span>Discount</span>
        <b>−{money(list - total)}</b>
      </div>
      <div className="row">
        <span>Delivery</span>
        <b>Free</b>
      </div>
      <div className="row total">
        <span>Total</span>
        <b>{money(total)}</b>
      </div>
      {children}
    </aside>
  )
}
export function Cart() {
  const { cart, busy } = useShop()
  if (!cart.length)
    return <Empty title="Your cart is empty" text="Pick an item to get started." />
  return (
    <>
      <Back />
      <h1>Shopping cart</h1>
      <section className="split">
        <div className="panel lines">
          {cart.map((i) => (
            <Line key={i.product_id} item={i} edit />
          ))}
        </div>
        <Summary items={cart}>
          {cart.some((i) => i.quantity > i.stock) ? (
            <div role="alert">Update unavailable items to continue.</div>
          ) : busy ? (
            <button className="btn" disabled>
              Updating…
            </button>
          ) : (
            <Link className="btn" to="/checkout">
              Checkout <ArrowRight size={18} />
            </Link>
          )}
        </Summary>
      </section>
    </>
  )
}
export function Checkout() {
  const { cart, products, user, reload, demo } = useShop(),
    [params] = useSearchParams(),
    nav = useNavigate()
  const [requestId] = useState(() => crypto.randomUUID()),
    [err, error] = useState(''),
    [busy, set] = useState(false)
  const direct = params.has('buy'),
    product = products.find((x) => x.id === Number(params.get('buy'))),
    quantity = Number(params.get('qty') || 1)
  const items = direct
    ? product
      ? [{ ...product, quantity, product_id: product.id }]
      : []
    : cart
  if (
    !items.length ||
    items.some(
      (i) =>
        !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > Math.min(99, i.stock),
    )
  )
    return (
      <Empty title="Review your items" text={err || 'An item is missing or unavailable.'}>
        <Link className="btn" to={direct ? '/' : '/cart'}>
          Go back
        </Link>
      </Empty>
    )
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    set(true)
    error('')
    const delivery = Object.fromEntries(new FormData(e.target))
    const review = items.map(({ product_id, quantity, price }) => ({
      product_id,
      quantity,
      price,
    }))
    try {
      const result = await api('orders', 'POST', {
        delivery,
        requestId,
        review,
        buyNow: direct ? review[0] : undefined,
      })
      await reload().catch(() => {})
      nav('/orders', { replace: true, state: { receipt: result.id } })
    } catch (e) {
      error(e.message)
      await reload().catch(() => {})
      set(false)
    }
  }
  const sample = demo && ['shopper@volt.test', 'admin@volt.test'].includes(user.email)
  return (
    <>
      <Back to={direct ? '/products/' + product.id : '/cart'}>
        {direct ? 'Product' : 'Cart'}
      </Back>
      <h1>Checkout</h1>
      <form onSubmit={submit} className="split">
        <div className="stack">
          <section className="panel">
            <h2>Delivery details</h2>
            <div className="fields">
              <label>
                Full name
                <input
                  required
                  name="name"
                  minLength="2"
                  maxLength="60"
                  defaultValue={user.name}
                />
              </label>
              <label>
                Mobile number
                <input
                  required
                  type="tel"
                  name="phone"
                  pattern="[6-9][0-9]{9}"
                  placeholder="10 digits"
                  defaultValue={user.phone || (sample ? '9000000000' : '')}
                />
              </label>
              <label className="full">
                Street address
                <input
                  required
                  name="address"
                  minLength="5"
                  maxLength="180"
                  defaultValue={sample ? '12 Sample Road' : ''}
                />
              </label>
              <label>
                City
                <input
                  required
                  name="city"
                  minLength="2"
                  defaultValue={sample ? 'Kolkata' : ''}
                />
              </label>
              <label>
                PIN code
                <input
                  required
                  name="pin"
                  pattern="[1-9][0-9]{5}"
                  inputMode="numeric"
                  defaultValue={sample ? '700109' : ''}
                />
              </label>
            </div>
          </section>
          <div className="panel lines">
            {items.map((i) => (
              <Line key={i.product_id} item={i} />
            ))}
          </div>
        </div>
        <Summary items={items}>
          <b className="inline">
            <Wallet size={19} />
            Cash on delivery
          </b>
          <p>Class project. No real payment or shipment.</p>
          {err && <div role="alert">{err}</div>}
          <button className="btn" disabled={busy}>
            {busy ? 'Placing order…' : 'Place order'} <ArrowRight size={18} />
          </button>
        </Summary>
      </form>
    </>
  )
}
export function Orders() {
  const [list, set] = useState(null),
    [err, error] = useState(''),
    loc = useLocation()
  useEffect(() => {
    api('orders')
      .then(set)
      .catch((e) => error(e.message))
  }, [])
  if (err)
    return (
      <Empty title="Could not load orders" text={err}>
        <button className="btn" onClick={() => location.reload()}>
          Retry
        </button>
      </Empty>
    )
  if (!list) return <p>Loading orders…</p>
  if (!list.length) return <Empty title="No orders yet" />
  return (
    <div className="orders">
      <Back />
      {loc.state?.receipt && (
        <div className="success">
          <CheckCircle /> Order #{loc.state.receipt} placed successfully
        </div>
      )}
      <h1>My orders</h1>
      <div className="stack">
        {list.map((o) => (
          <section className="panel" key={o.id}>
            <div className="row">
              <h3>Order #{o.id}</h3>
              <span>
                {new Date(o.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
              </span>
            </div>
            {o.items.map((i) => (
              <Line key={i.product_id} item={i} />
            ))}
            <div className="row total">
              <span>Cash on delivery</span>
              <b>{money(o.total)}</b>
            </div>
            <details>
              <summary>Delivery details</summary>
              <p>
                {o.delivery.name}, {o.delivery.address}, {o.delivery.city} {o.delivery.pin}
              </p>
            </details>
          </section>
        ))}
      </div>
    </div>
  )
}
