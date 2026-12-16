const jwt = require('jsonwebtoken')
const db = require('../config/db')
const { check } = require('../inputs')
module.exports = async (req, res, next) => {
  let id
  try {
    const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1]
    id = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }).id
  } catch {
    return res.status(401).json({ message: 'Please sign in again.' })
  }
  req.user = (
    await db.query('SELECT id,name,email,phone,role,created_at FROM users WHERE id=$1', [id])
  ).rows[0]
  check(req.user, 'Please sign in again.', 401)
  next()
}
