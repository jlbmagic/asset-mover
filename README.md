# Asset Mover

React + Vite widget for moving title assets between FileMaker companies/titles.

## What this UI does

- Browse source titles and their assets on the left.
- Choose transfer mode:
	- whole title (all assets)
	- selected assets only
- Pick destination company/title on the right.
- Move assets using FileMaker scripts via `fm-gofer`.

## Architecture

- `@tanstack/react-query` handles fetching and mutation state.
- `AssetMoverProvider` (context) owns:
	- title/company queries
	- source/destination selections
	- selected assets
	- transfer mutation
- `fm-gofer` is wrapped in `src/lib/fmClient.js`.
- Local mock data is used when not running inside FileMaker (`window.FileMaker` absent).

## Environment variables (optional)

You can override FileMaker script names in `.env`:

```bash
VITE_FM_FETCH_DATA_SCRIPT=Fetch Data
VITE_FM_TRANSFER_SCRIPT=Transfer Assets
VITE_FM_TIMEOUT_MS=15000
```

## FileMaker bootstrap hook

If FileMaker already has data loaded, pass it to the widget:

```javascript
window.loadApp(JSON.stringify({
	titles: [...],
	companies: [...]
}));
```

The provider listens for this payload and hydrates queries from it.

## Scripts

- `npm start` - run Vite dev server
- `npm run build` - build production widget
- `npm run upload` - upload built bundle using existing upload script
