const db = require('../config/db')
const { check, number, categories } = require('../inputs')
async function getAllProducts(req, res) {
  const result = await db.query('SELECT * FROM products WHERE active=1 ORDER BY id')
  res.json({ products: result.rows, demo: db.demo, categories })
}
async function getProductById(req, res) {
  const product = (
    await db.query('SELECT * FROM products WHERE active=1 AND id=$1', [number(req.params.id)])
  ).rows[0]
  check(product, 'Product not found.', 404)
  res.json({ product })
}
module.exports = { getAllProducts, getProductById }
