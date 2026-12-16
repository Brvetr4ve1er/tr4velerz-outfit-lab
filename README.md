# TR4VELERZ Outfit Lab

Game-menu outfit browser/builder for Drop 01 pre-orders. Six characters, 6-frame turnarounds, cross-character custom sets, reservations stored in Cloudflare KV (no payment taken).

- `site/` is what Cloudflare Pages serves (no build step). `site/_worker.js` handles `POST api/reserve` and serves static assets.
- `src/Main.dc.html` is the design artboard exported from the Claude canvas. `build/build.mjs` turns it into `site/index.html`:
  `node build/build.mjs src/Main.dc.html site <dir with node_modules for preact@10 and animejs@4.5.0>`
- KV binding name: `PREORDERS`. Reservations are keys `po:<timestamp>:<ref>` in the Cloudflare dashboard.
