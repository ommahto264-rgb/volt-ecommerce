-- Use a dedicated database. The runner substitutes SQLite's autoincrementing
-- INTEGER PRIMARY KEY for SERIAL PRIMARY KEY when running the local demo.
CREATE TABLE IF NOT EXISTS users (
 id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
 phone TEXT UNIQUE, password TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user'
 CHECK(role IN ('user','admin')), created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
 id SERIAL PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL,
 category TEXT NOT NULL, image TEXT NOT NULL, price INTEGER NOT NULL CHECK(price > 0),
 mrp INTEGER NOT NULL CHECK(mrp >= price), stock INTEGER NOT NULL CHECK(stock >= 0),
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
);
CREATE TABLE IF NOT EXISTS cart (
 id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
 product_id INTEGER NOT NULL REFERENCES products(id), quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 99),
 UNIQUE(user_id, product_id)
);
CREATE TABLE IF NOT EXISTS orders (
 id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
 created_at TEXT NOT NULL, delivery TEXT NOT NULL,
 total BIGINT NOT NULL CHECK(total > 0), request_id TEXT NOT NULL,
 UNIQUE(user_id,request_id)
);
CREATE TABLE IF NOT EXISTS order_items (
 id SERIAL PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
 product_id INTEGER NOT NULL REFERENCES products(id), title TEXT NOT NULL,
 image TEXT NOT NULL, price INTEGER NOT NULL CHECK(price > 0),
 quantity INTEGER NOT NULL CHECK(quantity > 0)
);
CREATE INDEX IF NOT EXISTS order_lines ON order_items(order_id);
CREATE TABLE IF NOT EXISTS seller_requests (
 user_id INTEGER PRIMARY KEY REFERENCES users(id), store TEXT NOT NULL, details TEXT NOT NULL,
 created_at TEXT NOT NULL
);
