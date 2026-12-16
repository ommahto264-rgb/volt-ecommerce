const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto')
const root = path.resolve(process.env.VOLT_ROOT || path.join(__dirname, '../..'))
require('dotenv').config({ path: path.join(root, 'backend/.env'), quiet: true })
const db = require('./config/db')
const app = require('./app')
async function start() {
  if (db.demo) {
    fs.mkdirSync(db.data, { recursive: true })
    const key = path.join(db.data, 'session.key')
    if (!fs.existsSync(key))
      fs.writeFileSync(key, crypto.randomBytes(48).toString('hex'), { mode: 0o600 })
    process.env.JWT_SECRET = fs.readFileSync(key, 'utf8')
  } else if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
    throw Error('Set JWT_SECRET to at least 32 random characters.')
  await db.init()
  const port = Number(process.env.PORT || 3000)
  const host = db.demo ? '127.0.0.1' : process.env.HOST || '127.0.0.1'
  const server = app.listen(port, host, () =>
    console.log(
      'Volt • ' +
        (db.demo ? 'SQLite class demo' : 'PostgreSQL') +
        ' • http://' +
        host +
        ':' +
        port,
    ),
  )
  server.on('error', (err) => {
    console.error(
      err.code === 'EADDRINUSE'
        ? 'Port in use. Close the other server or set PORT.'
        : err.message,
    )
    process.exit(1)
  })
}
start().catch((err) => {
  console.error('Could not start Volt:', err.message)
  process.exit(1)
})
