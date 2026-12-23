# Old-Town · 旧厂街

> **The official website for Old-Town, a hardcore FiveM roleplay community.**
> Rules, department recruitment, a full in-browser knowledge base, and a couple of small tools for the city's staff.

<p>
  <img alt="static site" src="https://img.shields.io/badge/build-none%20%C2%B7%20plain%20HTML%2FCSS%2FJS-2ea44f">
  <img alt="node" src="https://img.shields.io/badge/node-%3E%3D18-339933">
  <img alt="license" src="https://img.shields.io/badge/license-all%20rights%20reserved-lightgrey">
</p>

- 🌐 Live site: **https://ot.xnlove.online**
- 📚 Knowledge base: `/wiki.html`
- 🧾 Internal maintenance notes (Chinese): [`README-维护说明.md`](./README-维护说明.md)

---

## What this is

A hand-written static website — no bundler, no framework, no build step. Every page is a standalone `.html` file with its own scoped `<style>` block plus a shared design system in `assets/`.

On top of the static site there is one **optional** Node.js service (`server.js`) that exposes a small, token-protected read-only API used by the staff-only character lookup page. The public site works perfectly fine without it.

## Highlights

| Area | What's inside |
| --- | --- |
| **Landing page** | Dark, red-accented hero, three-step onboarding (install FiveM → download the asset pack → connect), feature grid, live status counters, news feed, recruitment CTA |
| **Knowledge base** | Single-page docs app (`wiki.html` + `wiki.js` + `wiki.css`): 30 articles, full-text search, grouped sidebar, deep-linkable sections, print styles |
| **City Hall** | Public rules (7 PDFs previewed in-page, no download needed), essential downloads, cross-links to the other departments |
| **Departments** | Police and Medical recruitment pages sharing one design system, each with its own accent color, application flow and mobile layout |
| **Staff tools** | Police notice generator, newspaper layout tool, license-plate generator |
| **Extras** | Custom 404, privacy & data notice, changelog, sitemap, robots policy |
| **Accessibility** | Keyboard-operable floating nav, visible focus rings, `prefers-reduced-motion` and print stylesheets |

## Pages

### Public

| File | Purpose |
| --- | --- |
| `index.html` | Landing page — the only entry point |
| `wiki.html` / `wiki.js` / `wiki.css` | Knowledge base; all content lives in the `docs` array inside `wiki.js` |
| `GOV.html` | City Hall — rules, downloads, department entry points |
| `Police.html` | Police department recruitment (three divisions) |
| `ambulance.html` | Medical department recruitment (`#about` / `#join` are deep-linkable) |
| `logs.html` | Changelog |
| `chepai.html` | License-plate generator |
| `privacy.html` | Privacy & data notice |
| `404.html` | Custom not-found page |

### Staff only — intentionally unlinked

These pages are **not** referenced from any public navigation, are disallowed in `robots.txt`, and carry `noindex`:

| File | Purpose |
| --- | --- |
| `choose.html` | Entry point for the two generators below |
| `Policetb.html` | Police notice generator (export as image) |
| `otrb.html` | Newspaper layout tool (multi-page, export as image) |
| `Name.html` | Character archive lookup — requires an access token from the API |

## Tech stack

- **Frontend** — plain HTML5, modern CSS (custom properties, `color-mix`, grid, `backdrop-filter`), vanilla ES6. Font Awesome 6 via CDN for icons.
- **Backend (optional)** — Node.js ≥ 18, Express 5, `mysql2`, `cors`. Token auth, per-IP rate limiting, field masking before anything leaves the server.
- **No dependencies on the frontend** — nothing to install, nothing to compile.

## Repository layout

```
.
├─ index.html … 404.html        all pages live at the repo root (deploy root = this folder)
├─ assets/
│  ├─ site.css / site.js        shared chrome: floating site nav, back-to-top, lazy-load, year
│  └─ branch.css                design system shared by GOV / Police / ambulance / choose
├─ images/                      logos and page artwork
├─ docs/
│  ├─ rules/                    7 rule PDFs served by GOV.html
│  ├─ reports/                  archived incident notices (not linked anywhere)
│  └─ Laws.pdf                  in-game law text referenced by the knowledge base
├─ server.js                    optional archive-lookup API
├─ .env.example                 environment template (copy to `.env`)
├─ robots.txt / sitemap.xml     crawler policy
├─ README.md                    this file
├─ README-维护说明.md            internal maintenance notes (Chinese)
└─ _archive/                    unused assets & old versions — git-ignored, never deploy
```

## Run it locally

Any static server works; opening files via `file://` breaks `fetch`/iframe features, so prefer HTTP:

```bash
# option A — Node
npx serve .

# option B — Python
python -m http.server 8080
```

Then visit <http://localhost:8080>.

### Optional: the archive-lookup API

```bash
cp .env.example .env          # fill in DB credentials and ACCESS_TOKEN
npm install
npm start                     # http://localhost:3000
```

Generate a token with:

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```

| Endpoint | Auth | Description |
| --- | --- | --- |
| `GET /api/health` | — | Liveness probe |
| `GET /api/check-db` | `X-Access-Token` | Database connectivity check |
| `GET /api/sample-players` | `X-Access-Token` | A few masked sample rows |
| `GET /api/search?name=` | `X-Access-Token` | Character lookup by name |

The token can be sent either as an `X-Access-Token` header or a `?token=` query parameter. Requests are limited per IP (default 30/min, `RATE_LIMIT`). Phone numbers and player identifiers are masked server-side before being returned.

## Design system

Three layers, each owning one scope:

| Layer | File | Tokens |
| --- | --- | --- |
| Site chrome | `assets/site.css` | `--ot-*` (floating nav, back-to-top) |
| Branch pages | `assets/branch.css` | `--dept` / `--dept-soft` / `--dept-line` |
| Knowledge base | `wiki.css` | `--wiki-*` (primary, radii, shadows, easing) |
| Landing page | `index.html` `<style>` | local `:root` for the dark/red hero theme |

Adding a new branch page is mostly a matter of reusing `.br-header`, `.br-hero`, `.br-card`, `.br-btn`, `.br-modal`, `.br-foot` and setting **one** accent color:

```css
:root {
  --dept: #4f8cff;                    /* Police blue */
  --dept-soft: rgba(79,140,255,.14);
  --dept-line: rgba(79,140,255,.34);
}
```

The floating navigation menu shares the same item list and order site-wide; only its color follows the current page. Resolution order: page-level `--ot-accent` → `--dept` → `--wiki-primary` → brand red `#ff4757`. Tints, glows and borders are derived with `color-mix()` inside `@supports`, with a hard-coded fallback for older browsers.

Responsive behaviour: at ≤ 860 px the header becomes a two-row layout (brand + horizontally scrollable nav), grids collapse to one column, and buttons stretch full width.

## Maintaining content

| Task | Where |
| --- | --- |
| Add / edit a knowledge-base article | `wiki.js` → `docs` array |
| Publish a new rule PDF | drop the file in `docs/rules/`, then duplicate a `.gov-rule` card in `GOV.html` and set `data-pdf` / `data-title` |
| Add a changelog entry | `logs.html` |
| Change brand color | `index.html` `:root` + `assets/site.css` `:root` |
| Add a department page | copy the structure of `Police.html`, reuse `assets/branch.css`, set `--dept` |

## Deployment

Static hosting (Nginx, Caddy, Netlify, Cloudflare Pages…) works out of the box — point the document root at this folder.

```nginx
server {
    listen 443 ssl http2;
    server_name ot.xnlove.online;
    root /var/www/old-town;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }

    # only if you deploy server.js
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Notes:

- Keep `_archive/` **out** of the deployed directory (it is git-ignored and robots-disallowed).
- Keep `.env` out of the web root and out of Git.
- `sitemap.xml` and `robots.txt` assume the `ot.xnlove.online` hostname — update them if you fork this.

## Privacy & security

- No analytics, no trackers, no third-party cookies on the public pages.
- The marker on the site's own privacy notice: only in-game character data is collected, never real identities or payment data.
- The staff lookup API masks phone numbers and identifiers server-side, requires an access token, and is rate-limited.
- Secrets live in `.env` only; `.gitignore` blocks `.env`, `*.pem`, `*.key`, `node_modules/` and `_archive/`.

## Browser support

Chromium 111+, Firefox 113+, Safari 16.4+ (the floor is set by `color-mix()`; the site degrades gracefully on older engines). Layout is verified at 320 / 390 / 768 / 1024 / 1280 px.

## Contributing

This is a community project, but the repository is maintained by the Old-Town operations team. If you spot a broken link, a typo in the rules, or a layout issue on your device, please open an issue with the page URL, browser and viewport width — screenshots help a lot.

## Disclaimer

Old-Town is a fan-run roleplay community. This project is **not affiliated with, endorsed by, or sponsored by** Rockstar Games, Take-Two Interactive, or the FiveM / Cfx.re team. All trademarks belong to their respective owners.

## License

**All rights reserved.** The source is public for transparency and archival purposes; it is not licensed for redistribution or reuse. Third-party assets keep their own licenses.
