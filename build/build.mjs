// Build the standalone outfit-lab site from the canvas artboard.
// usage: node build.mjs <Main.dc.html> <outdir> <depsdir>
import fs from 'node:fs';
import path from 'node:path';

const [src, out, deps] = process.argv.slice(2);
let html = fs.readFileSync(src, 'utf8');

function rep(str, from, to, label) {
  if (!str.includes(from)) throw new Error('patch target missing: ' + label);
  return str.split(from).join(to);
}

const helmet = html.match(/<helmet>([\s\S]*?)<\/helmet>/)[1];
const style = helmet.match(/<style>([\s\S]*?)<\/style>/)[1];
let tpl = html.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1];
let code = html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];

// assets: /_blob/<id> -> a/<id>.webp (relative so the site works under any base path)
tpl = tpl.replace(/\/_blob\/([a-f0-9]{32})/g, 'a/$1.webp');
code = code.replace(/'\/_blob\/([a-f0-9]{32})'/g, "'a/$1.webp'");
code = rep(code, "const B = id => '/_blob/' + id;", "const B = id => 'a/' + id + '.webp';", 'blob helper');
if (/_blob/.test(tpl + code)) throw new Error('unrewritten _blob reference left');

// --- real pre-order reservation (no payment) ---
tpl = rep(tpl, 'EMAIL FOR THE RECEIPT', 'EMAIL FOR YOUR RESERVATION', 'email label');
tpl = rep(tpl,
  '<button class="btn" onClick="{{placeOrder}}" style="width: 100%; padding: 18px; min-height: 58px">CONFIRM PRE-ORDER</button>',
  '<button class="btn" onClick="{{placeOrder}}" aria-busy="{{sending}}" style="width: 100%; padding: 18px; min-height: 58px">{{confirmLabel}}</button>',
  'confirm button');
tpl = rep(tpl,
  'Ships in the Drop 01 window (date TBC). Prototype: no payment is taken and nothing is sent.',
  'No payment today. This reserves your pieces; we email you to confirm final price, size and payment before Drop 01 ships (date TBC).',
  'confirm note');
tpl = rep(tpl,
  'Pre-order logged (prototype). We email you before it ships.',
  'Reservation {{orderRef}} saved. We email you to confirm before anything is charged.',
  'reserved note');

code = rep(code,
  "placeOrder: () => { if (!s.bag.length) { this.toast('BAG IS EMPTY'); return; } this.blip(523, 0.1); setTimeout(() => this.blip(784, 0.1), 100); setTimeout(() => this.blip(1046, 0.25), 200); this.setState({ ordered: true }); },",
  `placeOrder: () => {
      if (!s.bag.length) { this.toast('BAG IS EMPTY'); return; }
      if (this._busy) return;
      const el = document.getElementById('em'); const email = ((el && el.value) || '').trim();
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) { this.toast('ENTER A VALID EMAIL'); if (el) el.focus(); return; }
      this._busy = true; this.setState({ sending: true });
      const lines = s.bag.map(b => ({ cid: b.cid, i: b.i, v: b.v, n: b.n, m: b.m, who: b.who, size: b.size, q: b.q, p: b.p }));
      fetch('api/reserve', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, lines, total: s.bag.reduce((a, b) => a + b.p * b.q, 0), cur: 'EUR' }) })
        .then(r => r.ok ? r.json() : Promise.reject(r.status))
        .then(j => { this.blip(523, 0.1); setTimeout(() => this.blip(784, 0.1), 100); setTimeout(() => this.blip(1046, 0.25), 200); this.setState({ ordered: true, sending: false, ref: j.ref }); })
        .catch(() => { this.setState({ sending: false }); this.toast('COULD NOT RESERVE · TRY AGAIN'); })
        .then(() => { this._busy = false; });
    },
    sending: !!s.sending, confirmLabel: s.sending ? 'RESERVING…' : 'RESERVE MY PIECES', orderRef: s.ref || '',`,
  'placeOrder');

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Outfit Lab · TR4VELERZ</title>
<meta name="description" content="Numidea outfit lab: browse six characters, rotate each look, build your own set across characters and reserve it for Drop 01.">
<meta property="og:title" content="Outfit Lab · TR4VELERZ">
<meta property="og:description" content="Pick a character, rotate the look, mix pieces across characters, reserve for Drop 01.">
<meta property="og:image" content="a/188c41e54eeb45921bffae28535962b8.webp">
<meta name="theme-color" content="#070607">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Marcellus+SC&family=Barlow+Condensed:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>${style}
@media(max-width:1100px){#app>div{overflow:clip!important}.cols>*:nth-child(2){order:-1}}
@media(max-width:760px){
header{flex-wrap:wrap;height:auto!important;padding-bottom:6px!important;gap:8px!important}
header>[role=status]{display:none}
.stagebox{height:480px!important}
header>div[style*="flex: 1"]{flex-basis:100%!important;height:0}
nav[aria-label=Characters]{position:sticky!important;bottom:0;z-index:6!important;height:132px!important;padding:8px 12px 10px!important;overflow-x:auto;scroll-snap-type:x mandatory;background:rgba(7,6,7,.94);border-top:1px solid #2e2b2a}
nav[aria-label=Characters]>div:first-child{display:none!important}
nav[aria-label=Characters]>button{flex:0 0 112px!important;scroll-snap-align:start}
}
#app:empty::before{content:"LOADING THE LAB…";position:fixed;inset:0;display:grid;place-items:center;color:#d98e2b;font:700 18px 'Barlow Condensed',sans-serif;letter-spacing:.3em}
</style>
</head>
<body>
<div id="app"></div>
<template id="dc-template">${tpl}</template>
<noscript><p style="color:#efe8da;padding:24px;font-family:sans-serif">The outfit lab needs JavaScript.</p></noscript>
<script src="js/preact.min.js"></script>
<script src="js/anime.umd.min.js"></script>
<script src="js/runtime.js"></script>
<script>
${code}
window.__dcMount(Component);
</script>
</body>
</html>
`;

fs.mkdirSync(path.join(out, 'js'), { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), page);
fs.copyFileSync(path.join(deps, 'node_modules/preact/dist/preact.min.umd.js'), path.join(out, 'js/preact.min.js'));
fs.copyFileSync(path.join(deps, 'node_modules/animejs/dist/bundles/anime.umd.min.js'), path.join(out, 'js/anime.umd.min.js'));
fs.copyFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'runtime.js'), path.join(out, 'js/runtime.js'));
console.log('built', fs.statSync(path.join(out, 'index.html')).size, 'bytes');
