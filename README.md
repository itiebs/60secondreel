# 60secondreel

**IEEE EMBS IIT — 60 Seconds of Science** submission portal, featured reel archive, Admin dashboard, and Google Sheets Apps Script backend (`Code.gs`).

## Local Development

```bash
npm install
npm run dev
```

Run checks:

```bash
npm run lint
npm test
npm run build
```

## Deploying to Vercel

1. Import this GitHub repository in **Vercel** (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist` — preconfigured via `vercel.json`).
2. *(Optional)* Add `VITE_APPS_SCRIPT_URL` in **Vercel Project → Settings → Environment Variables** pointing to your deployed Google Apps Script Web App `/exec` URL (you can also connect it directly inside the portal's **Admin → Google Sheets & Code.gs** tab).
3. Deploy!

## Google Sheets Backend (`Code.gs`)

1. Open your Google Sheet → **Extensions → Apps Script** and paste [`Code.gs`](./Code.gs).
2. Under **Project Settings → Script Properties**, add `ADMIN_TOKEN` with your admin passcode.
3. Run `setupSheets()` once from the toolbar.
4. Click **Deploy → New deployment → Web app** (`Execute as: Me`, `Who has access: Anyone`) and paste the `/exec` URL into the portal's Admin panel or `VITE_APPS_SCRIPT_URL`.
