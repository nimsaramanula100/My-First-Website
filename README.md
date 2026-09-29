# Singharaja Heritage Tea

Static storefront pages and an Express/Mongoose API for the demo tea shop.

## Local setup

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env`, then set `MONGODB_URI` to a MongoDB Atlas connection string. In Atlas, allow the deployed Render service to connect and create a database user with access to the selected database.
4. Start the API with `npm run dev` or `npm start`. On its first connection it seeds/updates the nine catalog products from `data/products.js`.
5. Serve this directory as static files on port 5500 (for example `npx serve . -l 5500`), then open `product.html` or `tea type.html`. The frontend API client uses `http://localhost:3000` for local development and `api-config.js` for the deployed API URL.

## Frontend and API deployment

- Deploy the static site to Vercel with this repository root as the project root, the **Other** framework preset, no build command and `.` as the output directory. The included `vercel.json` leaves the existing `.html` page paths intact.
- Deploy the Node service to Render using `render.yaml`, or create a web service with build command `npm install` and start command `npm start`.
- Set `MONGODB_URI` in Render's environment to the Atlas connection string. Set `FRONTEND_ORIGIN` to the exact Vercel origin, such as `https://singharaja-heritage.vercel.app`. Multiple allowed origins can be comma-separated.
- Set `window.SINGHARAJA_API_URL` in `api-config.js` to the Render service origin, for example `https://singharaja-heritage-api.onrender.com`, then redeploy the frontend. This file is public frontend configuration; never put database credentials or private keys in it.
- Render supplies `PORT`; locally the server defaults to port 3000.

## API

- `GET /api/health` reports API and MongoDB connection status.
- `GET /api/products` returns active products from MongoDB.
- `POST /api/orders` validates customer details, product SKUs and quantities, calculates prices from the database and stores the customer/order.
- `GET /api/orders/:id` returns an order by its public order ID or MongoDB document ID for receipt generation.

Checkout is a demo only. The card option accepts the displayed Stripe test number `4242 4242 4242 4242` with a future expiry and 3-4 digit CVC; card data is never sent to the API. There is no payment processor, and API order status is illustrative rather than a real authorization. Do not use this implementation to accept live payments without a PCI-compliant provider and server-side payment verification.