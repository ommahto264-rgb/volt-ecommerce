const db = require('../config/db')
const { withCart } = require('./cartController')
const { check, field, number, qty } = require('../inputs')

function delivery(value = {}) {
  const name = field(value?.name, 'recipient', 2, 60)
  const address = field(value.address, 'street address', 5, 180)
  const city = field(value.city, 'city', 2, 60)
  const pin = field(value.pin, 'PIN code', 6, 6)
  const phone = field(value.phone, 'phone', 10, 10)
  check(
    /^[1-9]\d{5}$/.test(pin) && /^[6-9]\d{9}$/.test(phone),
    'Check your mobile number and PIN code.',
  )
  return JSON.stringify({ name, address, city, pin, phone })
}
async function placeOrder(req, res) {
  const user = req.user.id,
    body = req.body
  const requestId = field(body.requestId, 'checkout reference', 8, 100)
  const address = delivery(body.delivery)
  const result = await withCart(user, async (q) => {
    const previous = await q('SELECT id,total FROM orders WHERE user_id=$1 AND request_id=$2', [
      user,
      requestId,
    ])
    if (previous.rows.length) return previous.rows[0]
    const lines = body.buyNow
      ? [{ product_id: number(body.buyNow.product_id), quantity: qty(body.buyNow.quantity) }]
      : (
          await q('SELECT product_id,quantity FROM cart WHERE user_id=$1 ORDER BY product_id', [
            user,
          ])
        ).rows
    check(lines.length, 'Your cart is empty.')
    check(
      Array.isArray(body.review) && body.review.length === lines.length,
      'Your cart changed. Please review it again.',
      409,
    )
    let total = 0
    for (const item of lines) {
      const product = (
        await q(
          'SELECT title,price,image,stock FROM products WHERE active=1 AND id=$1' + db.lock,
          [item.product_id],
        )
      ).rows[0]
      check(
        product && product.stock >= item.quantity,
        'Stock changed. Please review your items.',
        409,
      )
      const shown = body.review.find((r) => r?.product_id === item.product_id)
      check(
        shown?.price === product.price && shown.quantity === item.quantity,
        'Your cart or a price changed. Review your order again.',
        409,
      )
      Object.assign(item, product)
      total += item.price * item.quantity
    }
    const order = (
      await q(
        `INSERT INTO orders(user_id,created_at,delivery,total,request_id)
      VALUES($1,$2,$3,$4,$5) RETURNING id,total`,
        [user, new Date().toISOString(), address, total, requestId],
      )
    ).rows[0]
    for (const item of lines) {
      await q('UPDATE products SET stock=stock-$1 WHERE id=$2', [
        item.quantity,
        item.product_id,
      ])
      await q(
        `INSERT INTO order_items(order_id,product_id,title,price,image,quantity)
        VALUES($1,$2,$3,$4,$5,$6)`,
        [order.id, item.product_id, item.title, item.price, item.image, item.quantity],
      )
    }
    if (!body.buyNow) await q('DELETE FROM cart WHERE user_id=$1', [user])
    return order
  })
  res.status(201).json({ id: result.id, total: Number(result.total) })
}
async function getOrders(req, res) {
  const rows = (
    await db.query(
      `SELECT o.id,o.created_at,o.total,o.delivery,i.product_id,i.title,i.image,i.quantity,i.price
    FROM orders o JOIN order_items i ON i.order_id=o.id WHERE o.user_id=$1 ORDER BY o.id DESC,i.id`,
      [req.user.id],
    )
  ).rows
  const orders = new Map()
  for (const { id, created_at, total, delivery, ...line } of rows) {
    if (!orders.has(id))
      orders.set(id, {
        id,
        created_at,
        total: Number(total),
        delivery: JSON.parse(delivery),
        items: [],
      })
    orders.get(id).items.push(line)
  }
  res.json([...orders.values()])
}
module.exports = { placeOrder, getOrders }
