# Repository Guidelines

## Project Structure & Module Organization

`server.js` wires the Express app and serves `public/`. API routers live in `routes/`; reusable business logic lives in `lib/` (`pricing.js`, `tax.js`, `inventory.js`, `ledger.js`, and related modules). `config.js` contains shop, coupon, tax, and inventory settings. `data/db.json` is the current file-backed application store. Browser assets are in `public/index.html`, `public/js/`, and `public/css/`. `docs/` contains architecture documentation. There is no test directory in this repository.

## Build, Test, and Development Commands

- `npm start` runs `node server.js` and starts the app on port 3000 by default; set `PORT` to change it.
- `npm test` is currently a placeholder that prints an error and exits unsuccessfully. No build or lint script is configured.

Do not treat the placeholder test command as validation. For changes, describe what you inspected or manually verified; add a test framework only as a deliberate project change.

## Coding Style & Naming Conventions

Follow the existing JavaScript style: CommonJS `require`/`module.exports`, two-space indentation, semicolons, and single-quoted strings. Use lowercase filenames such as `orders.js`, camelCase for functions and variables, and route handlers grouped by resource in `routes/`. Keep calculation and persistence logic in `lib/` rather than duplicating it in handlers. Preserve existing data shape when changing `data/db.json` consumers, and avoid committing real credentials or customer data.

## Testing Guidelines

No automated test framework or coverage requirement is present. If adding tests, document the chosen runner and command, and cover business rules such as coupon limits, GST calculations, inventory checks, order cancellation, and Khata updates. Do not claim `npm test` passes until its placeholder is replaced.

## Commit & Pull Request Guidelines

Recent history uses short, descriptive, lowercase subjects, often naming the feature (for example, “customer khata credit ledger and order cancellation”). Follow that style; no stricter convention is evident. A pull request should explain the behavior changed, list verification performed, link any relevant issue, and include screenshots for visible UI changes. Call out changes to persisted order or customer data shapes.

## Security & Configuration Tips

Keep secrets out of `config.js` and source control. The app stores application state in `data/db.json`; back up that file before manual edits and account for its file-backed persistence when changing write paths.
