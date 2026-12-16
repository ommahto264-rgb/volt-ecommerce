const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'volt-'))
process.env.VOLT_DATA = tmp
process.env.JWT_SECRET = require('node:crypto').randomBytes(40).toString('hex')
// Never use the application's live database. For PostgreSQL tests supply
// TEST_DATABASE_URL pointing ONLY to a fresh disposable database.
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
else delete process.env.DATABASE_URL
const db = require('../src/config/db')
const app = require('../src/app')
let server, url, a, b, admin
const delivery = {
  name: 'Test Buyer',
  address: 'Campus Lane',
  city: 'Kolkata',
  pin: '700109',
  phone: '9000000000',
}
const review = (product_id, quantity, price) => ({ product_id, quantity, price })
const request = (requestId, items, extra = {}) => ({
  requestId,
  review: items,
  delivery,
  ...extra,
})
async function api(route, method = 'GET', token, body, status = 200) {
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(body)
  }
  const res = await fetch(url + '/api/' + route, { method, headers, body })
  const data = await res.json()
  assert.equal(
    res.status,
    status,
    method + ' ' + route + ' ' + JSON.stringify(data).slice(0, 150),
  )
  return data
}
const account = (name) => ({
  name,
  email: name + '@example.test',
  password: 'TestDemo123!',
  role: 'admin',
})
before(async () => {
  await db.init()
  server = app.listen(0, '127.0.0.1')
  await new Promise((r) => server.once('listening', r))
  url = 'http://127.0.0.1:' + server.address().port
  ;[a, b, admin] = await Promise.all(
    ['one', 'two', 'manager'].map((name) =>
      api('auth/signup', 'POST', null, account(name), 201),
    ),
  )
  await db.query("UPDATE users SET role='admin' WHERE id=$1", [admin.user.id])
})
after(async () => {
  server?.close()
  await db.close()
  fs.rmSync(tmp, { recursive: true, force: true })
})
test('Signup hides the hash and ignores client roles. Duplicate emails are rejected', async () => {
  assert.equal('password' in a.user, false)
  assert.equal(a.user.role, 'user')
  await api('auth/signup', 'POST', null, account('ONE'), 409)
  assert.equal((await api('auth/login', 'POST', null, account('ONE'))).user.id, a.user.id)
  await api('auth/login', 'POST', null, { ...account('one'), password: 'bad' }, 401)
  await api('cart', 'GET', 'expired', null, 401)
})
test('Public catalogue, missing products and restricted writes', async () => {
  assert.equal((await api('products')).products.length, 12)
  await api('products/999', 'GET', null, null, 404)
  await api('createProduct', 'POST', a.token, {}, 403)
  await api('createProduct/1', 'DELETE', null, null, 401)
})
test('Zero, negative, fractional and excessive quantities are rejected', async () => {
  for (const quantity of [0, -1, 1.5, 100])
    await api('cart', 'POST', a.token, { product_id: 1, quantity }, 400)
  await api('cart', 'POST', a.token, { product_id: 1, quantity: 25 }, 409)
  assert.deepEqual(await api('cart', 'GET', a.token), [])
})
test('Concurrent adds merge. Another user cannot change or delete the line', async () => {
  await Promise.all(
    [1, 1].map((quantity) => api('cart', 'POST', a.token, { product_id: 1, quantity })),
  )
  const [item] = await api('cart', 'GET', a.token)
  assert.equal(item.quantity, 2)
  await api('cart/' + item.id, 'PUT', b.token, { quantity: 7 }, 404)
  await api('cart/' + item.id, 'DELETE', b.token, null, 404)
  assert.equal((await api('cart', 'GET', a.token))[0].quantity, 2)
})
test('Guest merge respects remaining stock. Buyer can edit and remove', async () => {
  const { cart, adjusted } = await api('cart', 'POST', b.token, {
    merge: true,
    items: [{ product_id: 2, quantity: 21 }],
  })
  assert.deepEqual(adjusted, [2])
  assert.equal(cart[0].quantity, 18)
  await api('cart/' + cart[0].id, 'PUT', b.token, { quantity: 2 })
  await api('cart/' + cart[0].id, 'DELETE', b.token)
  assert.deepEqual(await api('cart', 'GET', b.token), [])
})
test('Reject empty carts and stale prices without reducing inventory', async () => {
  await api('orders', 'POST', b.token, request('empty-key', []), 400)
  await api('orders', 'POST', a.token, request('price-key', [review(1, 2, 1)]), 409)
  assert.equal((await api('products/1')).product.stock, 24)
})
test('Buy now keeps the cart. Simultaneous duplicate submits return one order', async () => {
  const body = request('direct-key', [review(3, 1, 32999)], {
    buyNow: { product_id: 3, quantity: 1 },
  })
  const receipts = await Promise.all(
    [1, 2].map(() => api('orders', 'POST', a.token, body, 201)),
  )
  assert.equal(receipts[0].id, receipts[1].id)
  assert.equal((await api('cart', 'GET', a.token))[0].quantity, 2)
  assert.equal((await api('products/3')).product.stock, 6)
})
test('Multiple lines share one order, correct total and empty cart', async () => {
  await api('cart', 'POST', a.token, { product_id: 2 })
  const result = await api(
    'orders',
    'POST',
    a.token,
    request('order-key', [review(1, 2, 1999), review(2, 1, 2499)]),
    201,
  )
  assert.equal(result.total, 6497)
  assert.deepEqual(await api('cart', 'GET', a.token), [])
  const orders = await api('orders', 'GET', a.token)
  assert.equal(orders.length, 2)
  assert.equal(orders[0].items.length, 2)
  assert.deepEqual(await api('orders', 'GET', b.token), [])
})
test('Product uploads, edits and removal preserve purchase history', async () => {
  const form = new FormData()
  const fields = {
    title: 'Test hub',
    description: 'USB-C travel hub',
    category: 'Accessories',
    price: 700,
    stock: 3,
  }
  for (const [k, v] of Object.entries(fields)) form.set(k, v)
  form.set(
    'image',
    new Blob([fs.readFileSync(path.join(db.root, 'frontend/public/images/11.webp'))]),
    'hub.webp',
  )
  const { product } = await api('createProduct', 'POST', admin.token, form, 201)
  assert.match(product.image, /^data:image\/webp/)
  const edit = await api('createProduct/' + product.id, 'PUT', admin.token, {
    ...fields,
    price: 500,
  })
  assert.equal(edit.product.image, product.image)
  await api('createProduct/' + product.id, 'DELETE', admin.token)
  await api('createProduct/2', 'PUT', admin.token, { ...fields, price: 400 })
  await api('createProduct/2', 'DELETE', admin.token)
  await api('products/2', 'GET', null, null, 404)
  assert.equal((await api('orders', 'GET', a.token))[0].items[1].price, 2499)
})
test('A failed transaction rolls back writes. Seller requests require admin review', async () => {
  await assert.rejects(
    db.transaction(async (q) => {
      await q('UPDATE products SET stock=0 WHERE id=1')
      throw Error('cancel')
    }),
  )
  assert.equal((await api('products/1')).product.stock, 22)
  await api('sellers', 'POST', a.token, { store: 'Kaif Audio', details: 'Wireless audio' }, 201)
  await api('sellers', 'GET', b.token, null, 403)
  assert.equal((await api('sellers', 'GET', admin.token))[0].store, 'Kaif Audio')
})
test('Two buyers compete for the last unit. Only one order succeeds', async () => {
  await db.query('UPDATE products SET stock=1 WHERE id=4')
  const buy = async (user) => {
    const item = review(4, 1, 2299)
    const result = await fetch(url + '/api/orders', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + user.token, 'Content-Type': 'application/json' },
      body: JSON.stringify(request('last-unit', [item], { buyNow: item })),
    })
    return result.status
  }
  const statuses = await Promise.all([buy(a), buy(b)])
  assert.deepEqual(statuses.sort(), [201, 409])
  assert.equal((await api('products/4')).product.stock, 0)
})
