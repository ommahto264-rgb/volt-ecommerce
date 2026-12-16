const db = require('../config/db')
const { check, field, number, categories } = require('../inputs')
function values(req) {
  const b = req.body
  const title = field(b.title, 'product name', 2, 80),
    description = field(b.description, 'description', 5, 600)
  const price = number(b.price, 'price', 1, 9999999),
    mrp = number(b.mrp || price, 'list price', price, 9999999)
  const stock = number(b.stock, 'stock', 0, 99999)
  check(categories.includes(b.category), 'Choose a category.')
  let image = null
  if (req.file) {
    const buf = req.file.buffer
    const type =
      buf.subarray(0, 3).toString('hex') === 'ffd8ff'
        ? 'jpeg'
        : buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
          ? 'png'
          : buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP'
            ? 'webp'
            : null
    check(type, 'Choose a PNG, JPEG or WebP image up to 1 MB.')
    image = 'data:image/' + type + ';base64,' + buf.toString('base64')
  } else if (b.preset) image = '/images/' + number(b.preset, 'photo', 1, 12) + '.webp'
  return [title, description, b.category, price, mrp, stock, image]
}
async function createProduct(req, res) {
  const v = values(req)
  check(v[6], 'Choose a photo.')
  const result = await db.query(
    'INSERT INTO products(title,description,category,price,mrp,stock,image) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *',
    v,
  )
  res.status(201).json({ product: result.rows[0] })
}
async function updateProduct(req, res) {
  const result = await db.query(
    `UPDATE products SET title=$1,description=$2,category=$3,price=$4,mrp=$5,stock=$6,
    image=COALESCE($7,image) WHERE id=$8 AND active=1 RETURNING *`,
    [...values(req), number(req.params.id)],
  )
  check(result.rows.length, 'Product not found.', 404)
  res.json({ product: result.rows[0] })
}
async function deleteProduct(req, res) {
  const result = await db.query(
    'UPDATE products SET active=0,stock=0 WHERE id=$1 AND active=1 RETURNING id',
    [number(req.params.id)],
  )
  check(result.rows.length, 'Product not found.', 404)
  res.json({ message: 'Product removed.' })
}
module.exports = { createProduct, updateProduct, deleteProduct }
