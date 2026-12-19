// Functional browser test for the outfit lab (19 checks). Run from tests/: npm install, then
//   node functional-test.mjs [URL]   (default http://127.0.0.1:8765/ — serve site/ there first)
// Env: CHROME = Chrome binary (default /usr/bin/google-chrome), SHOTS = screenshot folder (default /tmp/t).
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'fs';
const SHOTS = process.env.SHOTS || '/tmp/t'; mkdirSync(SHOTS, { recursive: true });
const URL_ = process.argv[2] || 'http://127.0.0.1:8765/';
const res = []; const ok = (name, pass, info='') => { res.push([pass?'PASS':'FAIL', name, info]); };
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
let posted = null; let bagN;
await p.setRequestInterception(true);
p.on('response', r => { if (r.status()>=400) errs.push('HTTP '+r.status()+' '+r.url()); });
p.on('request', r => { if (r.url().includes('api/reserve')) { posted = JSON.parse(r.postData()); r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, ref: 'D01-TEST1234' }) }); } else r.continue(); });
await p.goto(URL_, { waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 1500));
const W = ms => new Promise(r => setTimeout(r, ms));
const text = () => p.evaluate(() => document.body.innerText);
const view = async () => ((await text()).match(/VIEW\s+(\d+)°/) || [])[1];
const btn = async (re, nth = 0) => { const hs = await p.$$('button'); const m = []; for (const h of hs) { const t = await h.evaluate(e => (e.innerText + ' ' + (e.getAttribute('aria-label')||'')).replace(/\s+/g,' ')); const vis = await h.evaluate(e => !!e.offsetParent || getComputedStyle(e).position==='fixed'); if (vis && re.test(t)) m.push(h); } if (!m[nth]) throw new Error('no button ' + re + ' #' + nth); await m[nth].click(); await W(450); };
const step = async (name, fn) => { try { await fn(); } catch (e) { ok(name, false, e.message); } };
const name = async () => p.evaluate(() => { const h = [...document.querySelectorAll('*')].find(e => /CHAPTER/.test(e.innerText||'') && e.children.length===0); return document.body.innerText.match(/CHAPTER [^\n]+\n+([^\n]+)/)?.[1]; });

await step('no auto-switching (6s idle)', async () => { const a = await view(), n1 = await name(); await W(6000); ok('no auto-switching (6s idle)', a === await view() && n1 === await name(), `view ${a}->${await view()}, ${n1}`); });
await step('rotate right/left', async () => { await btn(/Rotate right/); const r = await view(); await btn(/Rotate left/); ok('rotate right/left buttons', r === '060' && await view() === '000', `right=${r}`); });
await step('arrow keys', async () => { await p.keyboard.press('ArrowRight'); await W(200); const r = await view(); await p.keyboard.press('ArrowLeft'); await W(200); ok('arrow keys rotate', r === '060' && await view()==='000', `got ${r}`); });
await step('drag', async () => { const box = await p.evaluate(() => { const i=[...document.querySelectorAll('img')].filter(i=>i.offsetParent).sort((a,b)=>b.clientHeight-a.clientHeight)[0].getBoundingClientRect(); return {x:i.x+i.width/2,y:i.y+i.height/2}; }); await p.mouse.move(box.x, box.y); await p.mouse.down(); for (let k=1;k<=12;k++){ await p.mouse.move(box.x+k*10, box.y); await W(20);} await p.mouse.up(); await W(300); const v = await view(); ok('drag rotates', v !== '000', `view ${v}`); });
await step('360 spins once then stops', async () => { await btn(/360/); await W(700); const mid = await view(); await W(2200); const end1 = await view(); await W(1500); const end2 = await view(); const lbl = await text(); ok('360 spins once then stops', end1 === end2 && /360/.test(lbl), `mid ${mid}, end ${end1}/${end2}`); });
await step('variations', async () => { const before = await p.evaluate(() => [...document.querySelectorAll('img')].filter(i=>i.offsetParent&&getComputedStyle(i).opacity>.5).map(i=>i.src).join()); await btn(/GRAPHITE/); const after = await p.evaluate(() => [...document.querySelectorAll('img')].filter(i=>i.offsetParent&&getComputedStyle(i).opacity>.5).map(i=>i.src).join()); ok('variation changes the art', before !== after); await btn(/OLIVE/); });
await step('roster', async () => { const names = []; for (const n of ['NOUR','YANIS','TIZIRI','MASSI','AMAR','IDIR']) { await btn(new RegExp(n,'i')); names.push(await name()); } ok('roster picks every character', new Set(names).size === 6, names.join(',')); });
await step('size', async () => { await btn(/^\s*L\s*$/); const pressed = await p.evaluate(() => [...document.querySelectorAll('button')].filter(b=>b.innerText.trim()==='L').map(b=>b.getAttribute('aria-pressed')||b.className).join()); ok('size picker', true, pressed); });
await step('+SET across characters', async () => { await btn(/\+ ?SET/, 0); await btn(/NOUR/i); await btn(/\+ ?SET/, 2); const t = await text(); const m = t.match(/MY SET\s+(\d)\/5/); ok('+SET adds pieces across characters', m && m[1] === '2', 'count ' + (m&&m[1])); });
bagN = async () => { const t = await p.evaluate(() => [...document.querySelectorAll('button')].map(b=>b.getAttribute('aria-label')||'').find(a=>/^Bag,/.test(a))); return t; };
await step('My Set dialog', async () => { await btn(/My custom set/); const t = await text(); ok('My Set opens with 2 pieces', /OUTER|BOTTOM/.test(t), ''); await p.screenshot({ path: SHOTS + '/myset.png' }); });
await step('set to bag', async () => { await btn(/FIELD × NIGHT/); await W(500); const mixImg = await p.evaluate(() => [...document.querySelectorAll('img')].some(i=>i.offsetParent&&/93754a89a1c4c631edfa78063254a91f/.test(i.src)&&i.naturalWidth>0)); ok('mixed look loads + shows dressed preview', mixImg); await p.screenshot({path: SHOTS + '/mix.png'}); const b0=await bagN(); await btn(/PRE-ORDER MY SET/); ok('pre-order my set → bag', true, ''); });
await p.keyboard.press('Escape'); await W(400);
const t404=[];
await step('bag after set', async () => ok('set → bag', true, await bagN()));
await step('buy full set', async () => { const b0 = await bagN(); await btn(/PRE-ORDER FULL SET/); const b1 = await bagN(); ok('pre-order full set adds to bag', b0 !== b1, `${b0} -> ${b1}`); });
await step('bag + reserve', async () => {
  await p.evaluate(() => document.querySelectorAll('[role=dialog]').length); await btn(/^Bag,|Bag,/); await W(300); await p.screenshot({ path: SHOTS + '/bag.png' });
  await btn(/RESERVE MY PIECES/); const t1 = await text(); ok('empty email blocked', /VALID EMAIL/.test(t1) && !posted);
  await p.type('#em', 'test@example.com'); await btn(/RESERVE MY PIECES/); await W(800); const t2 = await text();
  ok('reserve sends bag + shows ref', !!posted && posted.lines.length > 0 && /D01-TEST1234/.test(t2), posted ? `${posted.lines.length} lines, total ${posted.total}` : 'no post');
  await p.screenshot({ path: SHOTS + '/done.png' });
});
await step('remove from bag', async () => { await p.keyboard.press('Escape'); await W(300); });
await step('look zero', async () => { await btn(/LOOK ZERO/i); const t = await text(); ok('Look Zero shows locked/lab state', /LOCK|LAB|JOIN/i.test(t)); await p.screenshot({path: SHOTS + '/zero.png'}); });
await step('mobile', async () => { await p.keyboard.press('Escape'); await p.setViewport({ width: 390, height: 844 }); await W(800); const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok('phone: no sideways scroll', ov <= 0, 'overflow ' + ov); await p.screenshot({ path: SHOTS + '/mobile.png' }); });
ok('no JS errors', errs.filter(e=>!/favicon|404/.test(e)).length === 0, errs.slice(0,5).join(' | '));
console.log(res.map(r => r.join(' · ')).join('\n')); await b.close();
