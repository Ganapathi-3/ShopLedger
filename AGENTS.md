# Stack

- Node.js with CommonJS modules and Express 4; `body-parser` parses JSON request bodies.
- Browser UI is static HTML, CSS, and JavaScript under `public/`.
- Application data is stored in `data/db.json` through synchronous filesystem reads and writes in `lib/store.js`.

# Module map

- `routes/customers.js` — customer and settlement API routes; delegates Khata work to `lib/ledger.js`.
- `routes/orders.js` — order listing, lookup, placement, and cancellation API routes.
- `routes/products.js` — product and active coupon API routes.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and admin export routes.
- `lib/coupons.js` — coupon normalization, validation, discount calculation, and active coupon listing.
- `lib/dates.js` — current date, date-key normalization, and fiscal-year helpers.
- `lib/inventory.js` — product lookup, sellable stock, stock checks, stock updates, and inventory summary.
- `lib/invoice.js` — invoice figure calculation and printable HTML rendering.
- `lib/ledger.js` — customer lookup/listing, Khata order debits/reversals, and settlements.
- `lib/orders.js` — order add, lookup, cancellation, and filtered listing.
- `lib/pricing.js` — subtotal, coupon discount delegation, and checkout totals with line GST.
- `lib/reports.js` — dashboard summary and comparison of stored order totals with invoice figures.
- `lib/store.js` — read/write `data/db.json` and append capped audit entries.
- `lib/tax.js` — GST rate resolution from item rate or HSN and CGST/SGST split.

# Commands

- Start the app: `npm start` (runs `node server.js`).
- Run tests: `node --test`. No test-named files are currently present; `npm test` is a placeholder that exits with an error.

# Rules

1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; they use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

# Current ticket

Invoice total and GST breakdown do not match what the customer was billed.

Allowed files: `lib/invoice.js` (`lib/tax.js` only if truly needed).
