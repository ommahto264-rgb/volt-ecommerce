const db = require('../config/db')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { check, field } = require('../inputs')
function session(user) {
  const { id, name, phone, email, role, created_at } = user
  const token = jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '2h' })
  return { user: { id, name, phone, email, role, created_at }, token }
}
async function signup(req, res) {
  const name = field(req.body.name, 'name', 2, 60)
  const email = field(req.body.email, 'email', 5, 160).toLowerCase()
  const phone = req.body.phone?.trim?.() || null
  const password = req.body.password
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a valid email.')
  check(!phone || /^[6-9]\d{9}$/.test(phone), 'Enter a valid 10-digit mobile number.')
  check(
    typeof password === 'string' &&
      password.trim().length >= 8 &&
      Buffer.byteLength(password) <= 72,
    'Use 8–72 characters for your password (up to 72 bytes).',
  )
  const hash = await bcrypt.hash(password, 10)
  const result = await db.query(
    'INSERT INTO users(name,email,password,phone,created_at) VALUES($1,$2,$3,$4,$5) RETURNING id,name,email,phone,role,created_at',
    [name, email, hash, phone, new Date().toISOString()],
  )
  res.status(201).json(session(result.rows[0]))
}
async function login(req, res) {
  const email = field(req.body.email, 'email', 5, 160).toLowerCase()
  const user = (await db.query('SELECT * FROM users WHERE email=$1', [email])).rows[0]
  check(
    user &&
      typeof req.body.password === 'string' &&
      (await bcrypt.compare(req.body.password, user.password)),
    'Incorrect email or password.',
    401,
  )
  res.json(session(user))
}
function getProfile(req, res) {
  res.json({ user: req.user })
}
module.exports = { signup, login, getProfile }
