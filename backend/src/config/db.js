const fs = require('node:fs')
const path = require('node:path')
const bcrypt = require('bcryptjs')
const catalog = require('./catalog.json')
const root = path.resolve(process.env.VOLT_ROOT || path.join(__dirname, '../../..'))
const demo = !process.env.DATABASE_URL
const data = process.env.VOLT_DATA || path.join(root, 'data')
let db, pool
let queue = Promise.resolve()
const lock = demo ? '' : ' FOR UPDATE'

// All SQLite operations share one connection. Queue whole transactions,
// including reads, so no request observes another request's pending writes.
function transaction(work) {
  if (demo) {
    const run = queue.then(async () => {
      const query = (sql, values = []) => {
        const statement = db.prepare(sql)
        const params = Object.fromEntries(values.map((v, i) => ['$' + (i + 1), v]))
        return { rows: statement.all(params) }
      }
      db.exec('BEGIN IMMEDIATE')
      try {
        const result = await work(query)
        db.exec('COMMIT')
        return result
      } catch (err) {
        db.exec('ROLLBACK')
        throw err
      }
    })
    queue = run.catch(() => {})
    return run
  }
  return usePostgres(work)
}
async function usePostgres(work) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await work(client.query.bind(client))
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}
const query = (sql, values) => transaction((q) => q(sql, values))
async function init() {
  let schema = fs.readFileSync(path.join(root, 'backend/schema.sql'), 'utf8')
  if (demo) {
    const { DatabaseSync } = require('node:sqlite')
    fs.mkdirSync(data, { recursive: true })
    db = new DatabaseSync(path.join(data, 'volt.sqlite'))
    db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;')
    db.exec(schema.replaceAll('SERIAL PRIMARY KEY', 'INTEGER PRIMARY KEY AUTOINCREMENT'))
  } else {
    const { Pool } = require('pg')
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 10000,
    })
    await pool.query(schema)
  }
  await transaction(async (q) => {
    if (!(await q('SELECT 1 FROM products LIMIT 1')).rows.length) {
      for (const [i, [title, category, price, mrp, stock, desc]] of catalog.entries())
        await q(
          'INSERT INTO products(title,category,price,mrp,stock,description,image) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          [title, category, price, mrp, stock, desc, '/images/' + (i + 1) + '.webp'],
        )
    }
    if (demo)
      for (const [name, role] of [
        ['Demo Shopper', 'shopper'],
        ['Store Admin', 'admin'],
      ]) {
        const email = role + '@volt.test'
        if (!(await q('SELECT id FROM users WHERE email=$1', [email])).rows.length)
          await q(
            'INSERT INTO users(name,email,password,role,created_at) VALUES($1,$2,$3,$4,$5)',
            [
              name,
              email,
              await bcrypt.hash('VoltDemo26!', 10),
              role === 'admin' ? 'admin' : 'user',
              new Date().toISOString(),
            ],
          )
      }
  })
}
async function close() {
  if (db) db.close()
  if (pool) await pool.end()
}
module.exports = { root, data, demo, init, close, transaction, query, lock }
