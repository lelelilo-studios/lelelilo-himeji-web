import { Hands } from './hands.js?v=22aea1f';
import { Plan } from './plan.js?v=22aea1f';
import { Sound } from './sound.js?v=22aea1f';
import { Pieces } from './mason.js?v=22aea1f';
import { phoneSide } from './mobile.js?v=22aea1f';
const BUILD = '22aea1f';
const PACKS = 'yes' === 'yes';
window.__lelelilo_build = BUILD;
const $ = id => document.getElementById(id);
const asked = new URLSearchParams(location.search);
const screens = ['loading', 'unsupported', 'failed'];
const show = id => { for (const s of screens) $(s).classList.toggle('hidden', s !== id); $(id).classList.remove('gone'); };
const mark = name => performance.mark(name);
let height = 0, done = 0, next = .3;
const built = (part, until = part) => { done = Math.max(done, Math.min(1, part)); next = Math.max(next, done, until); };
const rise = setInterval(() => {
height = height < done ? Math.min(done, height + Math.max(.01, (done - height) * .35)) : height + (next - height) * .012;
$('keep').style.setProperty('--built', height.toFixed(3));
$('status').textContent = `${Math.round(height * 100)} %`;
}, 60);
const fail = e => { console.error(e); $('errtext').textContent = String(e && e.message || e); show('failed'); };
$('again').addEventListener('click', () => location.reload());
async function adapter() {
if (!navigator.gpu) return isSecureContext ? '' : 'It needs a secure address (https).';
try {
if (await navigator.gpu.requestAdapter()) return null;
if (/Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent)) return 'On Linux, Chrome and Edge keep it switched off: open chrome://flags, enable “Unsafe WebGPU Support” and “Vulkan”, and start the browser again.';
return 'The browser has it, but found no graphics chip it can use.';
} catch (e) { return String(e.message || e); }
}
async function download(url) {
const res = await fetch(url);
if (!res.ok) throw new Error(`The castle could not be fetched (${res.status}).`);
if (!res.body) return res;
const total = +res.headers.get('content-length') || 0, reader = res.body.getReader(), parts = [];
let got = 0;
for (;;) {
const { done, value } = await reader.read();
if (done) break;
parts.push(value); got += value.length;
built(.02 + .28 * Math.min(1, got / (total || 8e6)), .34);
}
return new Response(new Blob(parts), { headers: { 'Content-Type': 'application/wasm' } });
}
async function compiled(url) {
const res = await download(url);
try { return await WebAssembly.compileStreaming(res.clone()); } catch { return WebAssembly.compile(await res.arrayBuffer()); }
}
async function pack(url) {
try { const res = await fetch(url); return res.ok ? await res.arrayBuffer() : null; } catch { return null; }
}
const KEPT = 'lelelilo-himeji';
const kept = {
read() { try { return JSON.parse(sessionStorage.getItem(KEPT)); } catch { return null; } },
write(now) { try { sessionStorage.setItem(KEPT, JSON.stringify([...now].slice(0, 9))); } catch { /* a private window keeps nothing */ } },
};
class Place {
constructor(spaces) {
this.spaces = spaces; this.at = -1; this.next = -1; this.since = 0; this.until = 0;
this.el = $('place');
this.el.addEventListener('click', e => { e.stopPropagation(); this.tell(); });
}
follow(space, t) {
if (space !== this.next) { this.next = space; this.since = t; }
if (space >= 0 && space !== this.at && t - this.since > 500) { this.at = space; this.fill(); this.open(false); this.for(5200, t); }
if (this.until && t > this.until) { this.until = 0; this.el.classList.add('away'); }
}
fill() {
const s = this.spaces[this.at]; if (!s) return;
this.el.querySelector('b').textContent = s.name;
this.el.querySelector('span').textContent = s.japanese;
this.el.querySelector('p').textContent = s.note;
this.el.disabled = !s.note;
}
open(on) { this.el.setAttribute('aria-expanded', String(on)); }
for(ms, t = performance.now()) { if (this.at >= 0) { this.el.classList.remove('away'); this.until = t + ms; } }
shown() { return !this.el.classList.contains('away'); }
ask() { if (!this.shown()) { this.open(false); this.for(5200); } }
tell() {
const on = !(this.shown() && this.el.getAttribute('aria-expanded') === 'true');
this.open(on && !!this.spaces[this.at]?.note); this.for(on ? 16000 : 1200);
}
}
function follow(castle, pieces) {
const spaces = JSON.parse(castle.spaces());
const place = new Place(spaces), body = document.body;
const fly = on => castle.fly(on);
const plan = new Plan(castle, spaces, { closed: () => { hands.rest(false); $('lelelilo').focus({ preventScroll: true }); } });
const hands = new Hands($('lelelilo'), castle, {
plan: () => { hands.rest(true); plan.open(castle.now()); },
fly: () => fly(!body.classList.contains('flying')),
ask: () => place.ask(), tell: () => place.tell(),
begun: () => $('hint').classList.add('away'),
});
$('fly').addEventListener('click', () => fly(!body.classList.contains('flying')));
$('open-plan').addEventListener('click', () => { hands.rest(true); plan.open(castle.now()); });
const sound = new Sound(castle, $('sound'));
let saved = 0, dark = 0;
const tick = t => {
const now = castle.now();
if (now.length) {
const flies = now[8] > 0, shown = now[9] > 0;
if (body.classList.contains('flying') !== flies) { body.classList.toggle('flying', flies); $('fly').setAttribute('aria-pressed', String(flies)); }
body.classList.toggle('shown', shown);
if (dark !== now[10]) { dark = now[10]; $('dark').style.opacity = dark; }
place.follow(now[7], t);
plan.follow(now);
sound.follow();
if (t - saved > 1500 && !shown) { saved = t; kept.write(now); }
}
requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
addEventListener('pagehide', () => { const now = castle.now(); if (now.length && !now[9]) kept.write(now); });
return { plan, hands, place, sound, pieces };
}
(async () => {
built(.02);
const why = await adapter();
if (why !== null) { $('why').textContent = why; show('unsupported'); return; }
try {
const phone = asked.has('phone') || (!asked.has('computer') && matchMedia('(hover: none) and (pointer: coarse)').matches);
const glue = new URL(`./pkg/himeji.js?v=${BUILD}`, import.meta.url).href;
const packs = new URL(`./packs/${phone ? 'phone' : 'computer'}/`, import.meta.url).href;
const [castle, wasm, first] = await Promise.all([import(glue), compiled(`./pkg/himeji_bg.wasm?v=${BUILD}`), PACKS ? pack(`${packs}first.pak?v=${BUILD}`) : null]);
mark('fetched');
built(.34, .4);
addEventListener('lelelilo-error', e => fail(e.detail));
let moment = null, page = null;
const at = asked.get('at') || '', before = asked.has('demo') || at || asked.has('capture') ? null : kept.read();
const last = before?.length === 9 ? before : null, hour = +asked.get('hour') || (last ? last[6] : 0);
const [wide, high] = (asked.get('size') || '').split('x').map(Number), canvas = $('lelelilo');
const begin = { at, put: last ? [last[0], last[8] ? last[3] - 1.65 : last[1], last[2], last[4], last[5]] : [], hour,
aspect: (wide || canvas.clientWidth || 1) / (high || canvas.clientHeight || 1) };
const pieces = new Pieces(wasm, { glue, first, phone, base: packs, begin, worker: asked.get('pieces') !== 'page', count: +asked.get('masons') || 0 });
const grow = () => {
if (page) return;
if (castle.now().length) { const part = castle.laid()[0]; built(.5 + .48 * part, .52 + .47 * part); }
requestAnimationFrame(grow);
};
addEventListener('lelelilo-ready', () => {
moment?.remove(); moment = null;
if (page) return;
built(1);
clearInterval(rise);
$('keep').style.setProperty('--built', 1); $('status').textContent = '100 %';
if (phone) setTimeout(() => pieces.alone(), 5000);
page = follow(castle, pieces);
window.__lelelilo = { castle, ...page };
const demo = asked.has('demo');
setTimeout(() => { $('loading').classList.add('gone'); $('visit').classList.remove('away'); }, 250);
if (!demo && !asked.has('capture')) setTimeout(() => $('hint').classList.remove('away'), 900);
$('lelelilo').focus({ preventScroll: true });
phoneSide();
});
addEventListener('lelelilo-lost', () => {
if (moment || !page) return;
moment = document.createElement('div'); moment.id = 'moment'; moment.textContent = 'One moment';
document.body.append(moment);
});
await castle.default({ module_or_path: wasm });
mark('module');
built(.4, .5);
castle.begin(phone, first ? new Uint8Array(first) : undefined, at || undefined);
pieces.follow(castle);
requestAnimationFrame(grow);
if (last) {
castle.put(last[0], last[8] ? last[3] : last[1], last[2], last[4], last[5]);
if (last[8]) castle.fly(true);
}
if (hour) castle.hour(hour);
if (asked.has('demo')) castle.show(+asked.get('seed') || 1, +asked.get('demo') || 60);
} catch (e) { fail(e); }
})();
