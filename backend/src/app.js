const express = require('express')
const path = require('node:path')
const db = require('./config/db')
const { field } = require('./inputs')
const auth = require('./middleware/authMiddleware')
const admin = require('./middleware/adminMiddleware')
const app = express()
app.disable('x-powered-by')
if (process.env.FRONTEND_ORIGIN)
  app.use(require('cors')({ origin: process.env.FRONTEND_ORIGIN }))
app.use(express.json({ limit: '64kb' }))
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  req.body ??= {}
  next()
})
app.use('/api/auth', require('./routes/authRoutes'))
app.use('/api/products', require('./routes/productRoutes'))
app.use('/api/cart', require('./routes/cartRoutes'))
app.use('/api/orders', require('./routes/orderRoutes'))
app.use('/api/createProduct', require('./routes/createProductRoutes'))
app.post('/api/sellers', auth, async (req, res) => {
  await db.query(
    `INSERT INTO seller_requests(user_id,store,details,created_at) VALUES($1,$2,$3,$4)
   ON CONFLICT(user_id) DO UPDATE SET store=excluded.store,details=excluded.details,created_at=excluded.created_at`,
    [
      req.user.id,
      field(req.body.store, 'store name', 2, 80),
      field(req.body.details, 'description', 5, 500),
      new Date().toISOString(),
    ],
  )
  res.status(201).json({ message: 'Application received.' })
})
app.get('/api/sellers', auth, admin, async (req, res) => {
  res.json(
    (
      await db.query(
        'SELECT s.*,u.email FROM seller_requests s JOIN users u ON u.id=s.user_id ORDER BY s.created_at DESC',
      )
    ).rows,
  )
})
app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint not found.' }))
const dist = path.join(db.root, 'frontend/dist')
app.use(express.static(dist))
app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')))
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.code === '23505' || err.message.includes('UNIQUE constraint failed'))
    return res.status(409).json({ message: 'That email or phone is already in use.' })
  if (err.name === 'MulterError')
    return res.status(400).json({ message: 'Choose one image up to 1 MB.' })
  if (err.type === 'entity.parse.failed')
    return res.status(400).json({ message: 'Invalid JSON.' })
  if (err.status && err.status < 500)
    return res.status(err.status).json({ message: err.code ? 'Request failed.' : err.message })
  console.error('Request error:', err.code || err.name)
  res.status(500).json({ message: 'Unable to complete the request. Try again.' })
})
module.exports = app
