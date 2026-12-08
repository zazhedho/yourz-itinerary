# 🎫 Yourz Itinerary Frontend

React 19 + Vite app for the [Yourz Itinerary](../README.md) API. Bilingual (Indonesian / English), mobile-first, with a field-journal design system (self-hosted fonts in `public/fonts`).

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173 (API expected at VITE_API_URL)
```

| Script | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm run preview` | Production build / preview it |
| `npm run lint` | ESLint |
| `npm test` / `npm run test:watch` | Vitest |

## Environment

Local development can use `frontend/.env`:

```env
VITE_API_URL=http://localhost:8080/api
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
VITE_GOOGLE_MAPS_API_KEY=your-google-maps-api-key
VITE_GOOGLE_MAPS_MAP_ID=your-google-maps-map-id
```

Production can override runtime config without rebuilding by replacing `public/env-config.js`:

```js
window.ENV_CONFIG = {
  API_URL: 'https://your-domain.com/api',
  GOOGLE_CLIENT_ID: 'your-google-oauth-client-id.apps.googleusercontent.com',
  GOOGLE_MAPS_API_KEY: 'your-google-maps-api-key',
  GOOGLE_MAPS_MAP_ID: 'your-google-maps-map-id',
}
```

<details>
<summary><b>Notes on Google and maps</b></summary>

- Google login/register buttons render only when `GOOGLE_CLIENT_ID` or `VITE_GOOGLE_CLIENT_ID` is set.
- The backend must use the matching `GOOGLE_CLIENT_ID` or include it in `GOOGLE_CLIENT_IDS`.
- Google Maps search needs `GOOGLE_MAPS_API_KEY`. Without a key the map shows an error panel, but the rest of the app keeps working.
- Advanced markers need `GOOGLE_MAPS_MAP_ID`; the local fallback uses `DEMO_MAP_ID`.

</details>

## Source layout

```text
src/
├── i18n/          # own provider, useT hook, id.js / en.js dictionaries
├── styles/        # theme.css (tokens) + per-feature CSS: shell, auth, trips, timeline, forms, account
├── components/    # common, itinerary, maps, trips, weather
├── pages/         # auth, trips, itinerary days/items, trip members, account
├── services/      # API clients (axios)
├── hooks/  utils/  contexts/
```

## Working here

- **Language:** every user-facing string comes from `src/i18n/id.js` and `en.js`. Add each key to **both** files. Default language follows the browser; the choice is stored in `localStorage`.
- **Design:** read [`../PRODUCT.md`](../PRODUCT.md) and [`../DESIGN.md`](../DESIGN.md) first. Use tokens from `theme.css`; amber is for "now" only, red only for destructive and error states.
- **Accessibility:** text ≥ 4.5:1, touch targets ≥ 44px, visible focus, one `h1` per page, translated `aria-label` on icon-only controls.
- **Tests:** add a test with each behaviour change; run `npm run lint && npm test && npm run build` before opening a PR.
