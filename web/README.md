# Karel Web

The browser app uses Svelte and Vite. The interpreter and levels run directly
in the browser (user code is never passed to JavaScript `eval`).

Run the app from the repository root:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`.

For production, run `npm run build` followed by `npm start`, then open
`http://localhost:3000`. The editor source is saved in browser `localStorage`.
The static site is also deployed to
`https://max9by.github.io/karel/` by GitHub Actions.
