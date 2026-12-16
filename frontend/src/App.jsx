import { useEffect, useState, useRef } from 'react'
import { Routes, Route, Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { X, ArrowUpRight } from 'lucide-react'
import { api, Store, read, write } from './store'
import Navbar from './components/Navbar'
import { Empty } from './components/Common'
import Home from './pages/Home'
import ProductDetails from './pages/ProductDetails'
import { Account, Auth, Seller } from './pages/Account'
import { Cart, Checkout, Orders } from './pages/Purchase'
import { Admin, ProductForm } from './pages/Admin'

const guestItems = (products) =>
  read('guest')
    .map((line) => {
      const product = products.find((p) => p.id === line.product_id)
      return product && { ...product, ...line }
    })
    .filter(Boolean)
function App() {
  const [products, setProducts] = useState([]),
    [categories, setCategories] = useState([]),
    [demo, setDemo] = useState(false)
  const [user, setUser] = useState(null),
    [cart, setCart] = useState([]),
    [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true),
    [error, setError] = useState('')
  const [saved, setSaved] = useState(() => read('saved.guest'))
  const [toast, setToast] = useState(null),
    timer = useRef(),
    locking = useRef(false)
  const nav = useNavigate(),
    loc = useLocation()
  function notify(message, link) {
    clearTimeout(timer.current)
    setToast({ message, link })
    timer.current = setTimeout(() => setToast(null), 3400)
  }
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])
  useEffect(() => {
    let alive = true
    async function start() {
      const data = await api('products')
      if (!alive) return
      setProducts(data.products)
      setDemo(data.demo)
      setCategories(data.categories)
      if (sessionStorage.getItem('volt.token')) {
        const { user } = await api('auth/profile')
        const items = await api('cart')
        if (!alive) return
        setUser(user)
        setCart(items)
        setSaved(read('saved.' + user.id))
      } else setCart(guestItems(data.products))
    }
    start()
      .catch((e) => {
        if (
          alive &&
          sessionStorage.getItem('volt.token') === null &&
          e.message.includes('sign in')
        )
          return
        if (alive) setError(e.message)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
      clearTimeout(timer.current)
    }
  }, [])
  useEffect(() => {
    function expire() {
      sessionStorage.removeItem('volt.token')
      setUser(null)
      setCart(guestItems(products))
      setSaved(read('saved.guest'))
      notify('Your session ended. Please sign in again.')
    }
    window.addEventListener('expired', expire)
    return () => window.removeEventListener('expired', expire)
  }, [products])
  async function reload() {
    const data = await api('products')
    setProducts(data.products)
    setCart(user ? await api('cart') : guestItems(data.products))
  }
  async function signin(result) {
    const { user, token } = result,
      guest = read('guest')
    let items,
      adjusted = []
    if (guest.length) {
      const merged = await api('cart', 'POST', { items: guest, merge: true }, token)
      items = merged.cart
      adjusted = merged.adjusted
      write('guest', [])
    } else items = await api('cart', 'GET', undefined, token)
    const likes = [...new Set([...read('saved.' + user.id), ...read('saved.guest')])]
    write('saved.' + user.id, likes)
    write('saved.guest', [])
    sessionStorage.setItem('volt.token', token)
    setUser(user)
    setCart(items)
    setSaved(likes)
    notify(
      adjusted.length
        ? 'Quantities adjusted to available stock. Review your cart.'
        : 'Welcome, ' + user.name.split(' ')[0] + '!',
    )
    nav(
      adjusted.length ? '/cart' : loc.state?.from || (user.role === 'admin' ? '/admin' : '/'),
      { replace: true },
    )
  }
  function logout() {
    sessionStorage.removeItem('volt.token')
    window.location.replace('/')
  }
  function favorite(id) {
    const list = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id]
    setSaved(list)
    write('saved.' + (user?.id || 'guest'), list)
    notify(list.includes(id) ? 'Saved to wishlist' : 'Removed from wishlist')
  }
  async function change(item, n = 1, add = false) {
    if (locking.current) return
    locking.current = true
    setBusy(true)
    try {
      const product_id = add ? item.id : item.product_id
      if (user) {
        const data = add
          ? await api('cart', 'POST', { product_id, quantity: n })
          : await api('cart/' + item.id, n ? 'PUT' : 'DELETE', n ? { quantity: n } : undefined)
        setCart(data.cart)
      } else {
        const lines = read('guest'),
          line = lines.find((l) => l.product_id === product_id)
        const quantity = n + (add ? line?.quantity || 0 : 0)
        if (quantity > Math.min(item.stock, 99))
          throw Error('That quantity is unavailable. Please check your cart.')
        if (line) line.quantity = quantity
        else lines.push({ product_id, quantity })
        write(
          'guest',
          lines.filter((l) => l.quantity > 0),
        )
        setCart(guestItems(products))
      }
      if (add) notify('Added to cart', '/cart')
      if (!n) notify('Removed from cart')
    } catch (e) {
      notify(e.message)
      await reload().catch(() => {})
    } finally {
      locking.current = false
      setBusy(false)
    }
  }
  const value = {
    products,
    categories,
    user,
    demo,
    saved,
    cart,
    busy,
    change,
    signin,
    logout,
    favorite,
    reload,
    notify,
  }
  const guarded = (element, admin = false) =>
    !user ? (
      <Navigate to="/login" state={{ from: loc.pathname + loc.search }} replace />
    ) : admin && user.role !== 'admin' ? (
      <Empty title="Admin access required" />
    ) : (
      element
    )
  return (
    <Store.Provider value={value}>
      <Navbar />
      <main className="wrap">
        {loading ? (
          <div className="loading">Opening the store…</div>
        ) : error ? (
          <Empty title="Could not load the store" text={error}>
            <button className="btn" onClick={() => location.reload()}>
              Try again
            </button>
          </Empty>
        ) : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/wishlist" element={<Home wishlist />} />
            <Route path="/products/:id" element={<ProductDetails key={loc.pathname} />} />
            <Route path="/login" element={<Auth key="login" />} />
            <Route path="/signup" element={<Auth key="signup" signup />} />
            <Route path="/profile" element={guarded(<Account />)} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={guarded(<Checkout />)} />
            <Route path="/orders" element={guarded(<Orders />)} />
            <Route path="/become-seller" element={guarded(<Seller />)} />
            <Route path="/admin" element={guarded(<Admin />, true)} />
            <Route path="/admin/add-product" element={guarded(<ProductForm />, true)} />
            <Route path="/admin/edit-product/:id" element={guarded(<ProductForm />, true)} />
            <Route path="*" element={<Empty title="Page not found" />} />
          </Routes>
        )}
      </main>
      <footer>
        <div className="wrap">
          <b>Volt</b>
          <span>Electronics store</span>
          <Link to="/orders">My orders</Link>
          <Link to={user?.role === 'admin' ? '/admin' : '/become-seller'}>
            {user?.role === 'admin' ? 'Manage store' : 'Sell on Volt'}{' '}
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </footer>
      {toast && (
        <div className="toast" role="status">
          {toast.message}
          {toast.link && (
            <Link onClick={() => setToast(null)} to={toast.link}>
              View cart
            </Link>
          )}
          <button aria-label="Dismiss" onClick={() => setToast(null)}>
            <X size={17} />
          </button>
        </div>
      )}
    </Store.Provider>
  )
}
export default App
