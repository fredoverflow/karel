# Karel Web

The browser app uses Svelte and Vite. Its Express API serves the levels and runs
Karel programs in a small, purpose-built interpreter (user code is never passed
to JavaScript `eval`).

Run the app from the repository root:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`. Vite forwards API requests to Express on port 3000.

For production, run `npm run build` followed by `npm start`, then open
`http://localhost:3000`. The editor source is saved in browser `localStorage`.
