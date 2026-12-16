# Volt

An electronics storefront for IT595 by Om Mahto and Md Kaif, adapted from the team's Amazon-style React and Express project. The full application includes source, prebuilt browser assets, an Express bundle and the database schema.

## Run the class demo

Extract the whole folder. Use Node.js 22.13+ on the 22.x line or Node 24. In this folder run `node start.cjs` or `npm start`. On Windows you may also use START-WINDOWS.cmd. Open http://127.0.0.1:3000 and keep the terminal running. No network, npm install, hosted database or cloud image key is required. An experimental SQLite notice on Node 22 is harmless.

- The Sign in screen offers Shopper and Admin shortcuts in local SQLite mode. For manual login, the accounts are shopper@volt.test and admin@volt.test, each with password `VoltDemo26!`.
- The demo binds to 127.0.0.1 and uses a local data folder for the database and session secret. Use only sample data. Never publish this demo through a public proxy. Cash on delivery is simulated. Seller requests are saved for review and grant no permissions.
- Guest cart and wishlist data reside in the browser. Sign-in merges the guest cart into that user's stored cart. Each account's wishlist is local to that browser. A session token lasts two hours in that tab.
- To start fresh, stop the server, move the data folder somewhere safe, clear this site's browser storage and restart. Keep the backup if you need old orders. For another port in Linux use `PORT=3010 node start.cjs` and browse to port 3010.
- A PostgreSQL URL already exported by your shell overrides demo mode. Start from a clean terminal or run `env -u DATABASE_URL node start.cjs` on Ubuntu, with no backend/.env.

## Develop and rebuild

Run `npm run setup` once with internet access. It installs the locked packages under backend and frontend. Run `npm test` for the API tests, `npm run lint` for React and `npm run build` to regenerate both frontend/dist and run/server.cjs. After editing source, rebuild before using the demo launcher. For hot reloading run `npm run dev --prefix backend` and `npm run dev --prefix frontend` in two terminals. Vite proxies /api to 127.0.0.1:3000. Use the URL printed by Vite. The single-server build serves SPA routes directly.

## Optional PostgreSQL mode

Use a **new, empty database**. The new order header and order item tables differ from the original project. This is a fresh schema, with no migration of existing or hosted data. Never point it at the old live database.

1. Copy backend/.env.example to backend/.env. Set DATABASE_URL to your dedicated connection string with the TLS settings required by your provider. Set JWT_SECRET to a random secret, e.g. use the output of `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. Keep the file private.
2. Run `node start.cjs`. On first start the app creates tables from backend/schema.sql and loads twelve products. In PostgreSQL mode there are no preset logins. Register a user in the UI.
3. The database owner may assign admin access to a verified account in this dedicated database with `UPDATE users SET role='admin' WHERE email='chosen@example.test';`. Substitute the actual address and sign in again.
4. Run tests against a separate, **disposable empty** PostgreSQL database with `TEST_DATABASE_URL='postgresql://...' npm test`. This suite writes test records and changes stock. By default tests use an isolated temporary SQLite file and ignore DATABASE_URL.

## How the store works

- frontend/src/App.jsx manages sessions, guest cart merging and route guards. The catalogue, cart, checkout and administration screens are in frontend/src/pages.
- backend/src/routes maps requests to controllers. JSON Web Tokens identify the account. The API looks up its current role and filters private data by user ID. Passwords use bcryptjs. Product photos can use local presets or JPEG, WebP and PNG uploads up to 1 MB stored as data URLs for this small catalogue.
- backend/src/config/db.js coordinates transactions. PostgreSQL uses a checked-out connection and row locks. SQLite serialises transactions. Checkout verifies the reviewed items against the current database, captures prices, reduces inventory and clears only the checked-out cart. Replaying a request ID for the same user returns the original order. Buy now leaves existing cart entries alone.
- Prices are whole Indian rupees. Discount badges round to the nearest percent. The sample catalogue, specifications and AI-generated product photographs are illustrative. No financial transactions, courier tracking or live order fulfilment are provided.

## API overview

| Endpoint | Operation |
| --- | --- |
| /api/auth/signup, /api/auth/login | POST credentials for a session |
| /api/auth/profile | GET the current profile |
| /api/products, /api/products/:id | GET the catalogue or one product |
| /api/cart, /api/cart/:id | GET, POST, PUT or DELETE the current user's items |
| /api/orders | POST checkout or GET grouped receipts |
| /api/createProduct, /api/createProduct/:id | Admin POST, PUT or DELETE |
| /api/sellers | POST a request or GET applications as admin |

See backend/test/store.test.js for executable request examples. See THIRD-PARTY.txt for bundled package notices. This is a lab application. Before public use, review secret management, rate limits, uploads, retention of personal information, backups and applicable payment requirements.
