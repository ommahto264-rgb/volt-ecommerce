const db = require('../config/db')
const { check, number, qty } = require('../inputs')

// Mutations and checkout must agree on the contents of each user's cart.
function withCart(user, work) {
  return db.transaction(async (q) => {
    await q('SELECT id FROM users WHERE id=$1' + db.lock, [user])
    return work(q)
  })
}
async function readCart(q, user) {
  return (
    await q(
      `SELECT c.id,c.product_id,c.quantity,p.title,p.price,p.mrp,p.stock,p.image,p.active
    FROM cart c JOIN products p ON p.id=c.product_id WHERE c.user_id=$1 ORDER BY c.product_id`,
      [user],
    )
  ).rows
}
async function getCartItems(req, res) {
  res.json(await readCart(db.query, req.user.id))
}
async function addToCart(req, res) {
  const user = req.user.id
  const lines = req.body.items ?? [req.body]
  check(
    Array.isArray(lines) && lines.length > 0 && lines.length <= 100,
    'Choose 1 to 100 products.',
  )
  const items = lines
    .map((i) => ({
      id: number(i?.product_id),
      quantity: qty(i.quantity === undefined ? 1 : i.quantity),
    }))
    .sort((a, b) => a.id - b.id)
  res.json(
    await withCart(user, async (q) => {
      const adjusted = []
      for (const item of items) {
        const product = (
          await q('SELECT stock FROM products WHERE id=$1 AND active=1' + db.lock, [item.id])
        ).rows[0]
        const current =
          (
            await q('SELECT quantity FROM cart WHERE user_id=$1 AND product_id=$2', [
              user,
              item.id,
            ])
          ).rows[0]?.quantity || 0
        const limit = Math.min(product?.stock || 0, 99)
        let next = current + item.quantity
        if (next > limit && req.body.merge === true) {
          adjusted.push(item.id)
          if (current >= limit) continue
          next = limit
        }
        check(next <= limit, 'That quantity is unavailable. Please check your cart.', 409)
        await q(
          `INSERT INTO cart(user_id,product_id,quantity) VALUES($1,$2,$3)
        ON CONFLICT(user_id,product_id) DO UPDATE SET quantity=excluded.quantity`,
          [user, item.id, next],
        )
      }
      return { cart: await readCart(q, user), adjusted }
    }),
  )
}
async function updateCartItem(req, res) {
  const user = req.user.id,
    id = number(req.params.id),
    quantity = qty(req.body.quantity)
  res.json(
    await withCart(user, async (q) => {
      const item = (
        await q('SELECT product_id FROM cart WHERE id=$1 AND user_id=$2', [id, user])
      ).rows[0]
      check(item, 'Cart item not found.', 404)
      const product = (
        await q('SELECT stock FROM products WHERE id=$1 AND active=1' + db.lock, [
          item.product_id,
        ])
      ).rows[0]
      check(product && quantity <= product.stock, 'That quantity is unavailable.', 409)
      await q('UPDATE cart SET quantity=$1 WHERE id=$2 AND user_id=$3', [quantity, id, user])
      return { cart: await readCart(q, user) }
    }),
  )
}
async function deleteCartItem(req, res) {
  const user = req.user.id
  res.json(
    await withCart(user, async (q) => {
      const removed = await q('DELETE FROM cart WHERE id=$1 AND user_id=$2 RETURNING id', [
        number(req.params.id),
        user,
      ])
      check(removed.rows.length, 'Cart item not found.', 404)
      return { cart: await readCart(q, user) }
    }),
  )
}
module.exports = { getCartItems, addToCart, updateCartItem, deleteCartItem, withCart }
