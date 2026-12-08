# Setup and publishing

## Run locally

Requirements: Node.js 20 or newer and npm.

```powershell
git clone https://github.com/Lax404/nodal-rfid-inventory.git
cd nodal-rfid-inventory
npm ci
npm run dev
```

Open the URL Vite prints. The dashboard is a front-end simulation; no hardware,
backend, database, or API key is needed. You can also open `demo/index.html`
directly for the standalone demo.

Check changes before publishing:

```powershell
npm run typecheck
npm run build
```

## GitHub Pages

The included `.github/workflows/pages.yml` builds the React/Vite app, copies
the single-file demo to `/demo/`, and deploys both through GitHub Actions.

1. Push the `main` branch to `Lax404/nodal-rfid-inventory`.
2. Open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Push a commit (or run the workflow from **Actions → Deploy to GitHub Pages
   → Run workflow**).
5. Wait for the workflow to finish successfully. First deployment commonly
   takes a few minutes; check the Actions run and the Pages page for status.
6. Visit `https://lax404.github.io/nodal-rfid-inventory/`. The standalone
   version is at `https://lax404.github.io/nodal-rfid-inventory/demo/`.

Do not select **Deploy from a branch** when using the included workflow;
that mode will not build the React/TypeScript source. If Actions deployment
fails, confirm the workflow has Pages write and ID-token permissions and that
Pages Source is set to GitHub Actions.

### If Pages returns 404

- Confirm the repository is public (or Pages access is available on your plan).
- Confirm Pages Source is **GitHub Actions** and the latest deployment completed.
- Check the workflow's build/deploy logs in **Actions** for failures.
- Verify the URL spelling, repository name, and lowercase path:
  `https://lax404.github.io/nodal-rfid-inventory/`.
- Wait a few minutes after the first successful deployment, then hard-refresh
  or try a private browser window.
- Ensure `vite.config.ts` uses the repository base path
  `/nodal-rfid-inventory/` and redeploy after changing it.

## GitHub repository details

- **Description:** A simulation-first RFID inventory dashboard with mock tag
  scans, low-stock alerts, reader controls, and a standalone demo.
- **Topics:** `iot`, `rfid`, `esp32`, `inventory-management`,
  `smart-inventory`, `react`, `typescript`, `github-pages`
- **Social preview idea:** Use the Nodal logo, a cropped dashboard screenshot,
  and the tagline “Every tagged asset. One clearer picture.” Keep real tag
  identifiers and private inventory out of the image.
- Existing root `aisle-*.png` captures contain a third-party watermark and are
  excluded by `.gitignore`; replace them with approved screenshots under
  `assets/` if you want to publish dashboard images.
- **Pinned repository:** On your GitHub profile, use **Customize your pins** to
  pin this repo after publishing.

## Security and privacy

Never publish Wi-Fi passwords, database credentials, API tokens, private keys,
real EPC/tag UIDs, or screenshots/logs containing sensitive operational data.
Keep local values in `.env` (already ignored) and commit only `.env.example`
with placeholders. The current demo does not consume environment variables.

If a secret was committed, revoke/rotate it immediately; deleting the file in a
new commit does not remove it from history. For a public repository, use
`git-filter-repo` to remove the affected file or replace the exposed value in
all history, force-push the cleaned branch, and coordinate with collaborators.
Treat cached clones and forks as exposed; rotating the secret is essential.
