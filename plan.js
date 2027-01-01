const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const short = name => { const own = name.replace(/^(Basement|[A-Z][a-z]+ floor), /, ''); return own[0].toUpperCase() + own.slice(1); };
const make = (name, attrs = {}, parent) => { const el = document.createElementNS(NS, name); for (const k in attrs) el.setAttribute(k, attrs[k]); parent?.append(el); return el; };
const clock = h => `${Math.floor(h + 1e-6)}:${String(Math.round((h - Math.floor(h + 1e-6)) * 60) % 60).padStart(2, '0')}`;
const SEA = 60.9;
const STOREY = ['under', 'ground', 'other', 'low', 'stairs', 'arrows', 'thin', 'solid'].map(kind => [kind, kind]);
const HILL = [['water', 'water'], ['contour', 'contours'], ['contour strong', 'strong'], ['built', 'roofs'], ['stroke', 'strokes'], ['foot', 'feet'], ['top', 'tops'],
['bridge', 'bridges'], ['plastered', 'plaster'], ['plastered gap', 'plaster'], ['thin', 'doors'], ['solid', 'walls'], ['eaves', 'roofs'], ['way', 'way']];
export class Plan {
constructor(castle, spaces, does) {
Object.assign(this, { castle, spaces, does, el: $('plan'), svg: $('sheet'), sheets: null, level: -1, view: { x: 0, y: 0, k: .1 }, fingers: new Map(), now: null, lit: -1 });
this.names = document.createElement('div'); this.names.id = 'names'; this.svg.after(this.names);
$('close-plan').addEventListener('click', () => this.close());
$('show').addEventListener('click', () => { this.close(); castle.show(Date.now() >>> 8, 0); });
$('open-sources').addEventListener('click', () => this.sources(true));
$('close-sources').addEventListener('click', () => this.sources(false));
addEventListener('keydown', e => {
if (!this.shown() || e.metaKey || e.altKey || e.ctrlKey) return;
if (e.code === 'Escape') { e.preventDefault(); if ($('sources').classList.contains('away')) this.close(); else this.sources(false); }
if (e.code === 'KeyM' && !e.repeat) { e.preventDefault(); this.sources(false); this.close(); }
const up = { PageUp: 1, PageDown: -1 }[e.code]; if (up && this.sheets?.[this.level + up]) this.turn(this.level + up);
});
this.hour();
this.svg.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016) * (e.deltaMode ? 24 : 1)), e.clientX, e.clientY); }, { passive: false });
this.svg.addEventListener('pointerdown', e => this.press(e));
this.svg.addEventListener('pointermove', e => this.move(e));
for (const type of ['pointerup', 'pointercancel']) this.svg.addEventListener(type, e => this.release(e, type === 'pointerup'));
addEventListener('resize', () => { if (this.shown()) { this.fit(); this.draw(); } });
}
shown() { return !this.el.classList.contains('away'); }
sources(on) { $('sources').classList.toggle('away', !on); $('sources').inert = !on; if (on) { $('sources').scrollTop = 0; $('close-sources').focus({ preventScroll: true }); } }
hour() {
const input = $('hour'), out = document.querySelector('#hours output'), el = this.el;
const [first, last] = this.castle.hours(); input.min = first; input.max = last;
const tell = () => { out.textContent = clock(+input.value); input.setAttribute('aria-valuetext', out.textContent); };
this.tell_hour = h => { if (document.activeElement !== input || !this.held) { input.value = h; tell(); } };
let rest = 0;
const see = () => { clearTimeout(rest); el.classList.add('seeing'); };
const back = ms => { clearTimeout(rest); rest = setTimeout(() => el.classList.remove('seeing'), ms); };
input.addEventListener('pointerdown', () => { this.held = true; see(); });
for (const type of ['pointerup', 'pointercancel']) input.addEventListener(type, () => { this.held = false; back(900); });
input.addEventListener('input', () => { see(); if (!this.held) back(1600); tell(); this.castle.hour(+input.value); });
}
open(now) {
if (!this.sheets) this.build();
if (!this.sheets.length) return;
this.now = now;
const at = this.spaces[now[7]];
this.turn(at ? at.level : 0);
this.tell_hour(now[6]);
this.el.inert = false; this.el.classList.remove('away');
$('close-plan').focus({ preventScroll: true });
}
close() {
if (!this.shown()) return;
this.el.classList.add('away'); this.el.classList.remove('seeing'); this.el.inert = true; this.fingers.clear();
this.does.closed();
}
build() {
this.sheets = JSON.parse(this.castle.sheets());
this.hill = JSON.parse(this.castle.site() || 'null');
this.paper = make('g', {}, this.svg);
const wide = Math.max(...this.sheets.filter(s => /^[B\d]/.test(s.mark)).map(s => s.box[2] - s.box[0]), 1);
this.buttons = this.sheets.map((sheet, i) => {
const button = document.createElement('button'), mark = document.createElement('b');
mark.textContent = sheet.mark; button.append(mark);
button.setAttribute('aria-label', sheet.name); button.title = sheet.name;
button.style.setProperty('--wide', Math.min(1, Math.max(.34, (sheet.box[2] - sheet.box[0]) / wide)).toFixed(3));
button.addEventListener('click', () => this.turn(i));
$('storeys').append(button);
return button;
});
const you = document.createElement('div'); you.className = 'you';
const svg = make('svg', { viewBox: '-60 -60 120 120' }, you);
const light = make('radialGradient', { id: 'sight', cx: 0, cy: 0, r: 58, gradientUnits: 'userSpaceOnUse' }, make('defs', {}, svg));
make('stop', { offset: '.1', 'stop-color': '#b03a2b', 'stop-opacity': '.42' }, light);
make('stop', { offset: '1', 'stop-color': '#b03a2b', 'stop-opacity': '0' }, light);
this.cone = make('path', { d: 'M0 0L-34 -48A59 59 0 0 1 34 -48Z', fill: 'url(#sight)' }, svg);
make('circle', { r: 6, fill: '#b03a2b', stroke: '#faf8f2', 'stroke-width': 1.5 }, svg);
this.you = you;
}
turn(level) {
const sheet = this.sheets[level], again = this.level === level;
this.level = level; this.light(-1);
this.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === level)));
const [name, japanese] = [sheet.name, sheet.japanese];
this.el.querySelector('h2').textContent = name;
this.el.querySelector('header span').textContent = japanese;
this.el.querySelector('header small').textContent = `${(SEA + sheet.floor).toFixed(1)} m above the sea`;
if (!again) {
this.paper.replaceChildren();
const hill = sheet.outside && this.hill, lines = hill || sheet;
for (const [how, which] of hill ? HILL : STOREY) if (lines[which]) make('path', { class: how, d: lines[which] }, this.paper);
this.areas = new Map();
for (const room of sheet.rooms) this.areas.set(room.space, make('path', { class: 'room', d: room.outline, 'data-space': room.space }, this.paper));
this.names.replaceChildren(); this.labels = [];
for (const room of sheet.rooms) {
const s = this.spaces[room.space], label = document.createElement('span'), small = document.createElement('small');
label.textContent = short(s.name); small.textContent = s.japanese.replace(/^(地下|.階) /, ''); small.lang = 'ja'; label.append(small);
this.names.append(label); this.labels.push({ room, label, w: 0, h: 0 });
}
this.names.append(this.you);
const list = $('rooms'); list.replaceChildren();
for (const room of [...sheet.rooms].sort((a, b) => a.space - b.space)) {
const s = this.spaces[room.space], li = document.createElement('li'), button = document.createElement('button'), small = document.createElement('small');
button.textContent = short(s.name); small.textContent = s.japanese.replace(/^(地下|.階) /, ''); small.lang = 'ja'; button.append(small); button.dataset.space = room.space;
button.addEventListener('click', () => this.go(room.space));
button.addEventListener('pointerenter', () => this.light(room.space));
button.addEventListener('pointerleave', () => this.light(-1));
li.append(button); list.append(li);
}
for (const l of this.labels) { l.w = l.label.offsetWidth; l.h = l.label.offsetHeight; }
}
this.fit(); this.draw();
}
fit() {
const [x0, y0, x1, y1] = this.sheets[this.level].box, w = innerWidth, h = innerHeight, low = h <= 520;
const list = $('rooms').offsetWidth, left = Math.max(...this.buttons.map(b => b.getBoundingClientRect().right)) + 14;
const right = w - (list ? list + 40 : 18), top = low ? 56 : 84, bottom = h - (w <= 700 ? 118 : low ? 66 : 84);
const k = Math.min((right - left) / (x1 - x0), (bottom - top) / (y1 - y0)) / 100;
this.view = { k, x: (left + right) / 2 - (x0 + x1) * 50 * k, y: (top + bottom) / 2 - (y0 + y1) * 50 * k };
this.least = k * .7; this.most = Math.max(1.4, k * 4);
}
draw() {
const { x, y, k } = this.view;
this.paper.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(5)})`);
const taken = [];
for (const { room, label, w, h } of this.labels) {
const [rw, rh] = [room.size[0] * 100 * k, room.size[1] * 100 * k], up = rh > rw * 1.25 && w > rw - 6;
const [bw, bh] = up ? [h, w] : [w, h], cx = x + room.at[0] * 100 * k, cy = y + room.at[1] * 100 * k;
const box = [cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2];
const fits = bw < rw * 1.15 && bh < rh * 1.05 && !taken.some(t => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]);
label.style.visibility = fits ? '' : 'hidden';
if (fits) { taken.push(box); label.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)${up ? ' rotate(-90deg)' : ''}`; }
}
const step = [.5, 1, 2, 5, 10, 20, 50, 100, 200].findLast(m => m * 100 * k <= 110) || .5;
$('scale').querySelector('i').style.width = `${step * 100 * k}px`;
$('scale').querySelector('span').textContent = `${step} m`;
this.mark();
}
follow(now) { this.now = now; if (this.shown() && this.sheets) { this.mark(); if (!this.held) this.tell_hour(now[6]); } }
mark() {
const { now, view: { x, y, k } } = this; if (!now?.length) return;
const here = this.spaces[now[7]], level = here ? here.level : 0;
this.buttons.forEach((b, i) => b.classList.toggle('here', i === level));
for (const b of $('rooms').querySelectorAll('button')) b.classList.toggle('here', +b.dataset.space === now[7]);
this.you.style.display = level === this.level ? '' : 'none';
this.you.style.transform = `translate(${x + now[0] * 100 * k}px, ${y + now[2] * 100 * k}px)`;
this.cone.setAttribute('transform', `rotate(${(-now[4] * 180 / Math.PI).toFixed(1)})`);
}
light(space) {
if (this.lit === space) return;
this.areas?.get(this.lit)?.classList.remove('lit'); this.areas?.get(space)?.classList.add('lit'); this.lit = space;
}
go(space) { this.light(space); this.castle.visit(space); this.close(); }
zoom(by, cx, cy) {
const v = this.view, k = Math.max(this.least, Math.min(this.most, v.k * by)), r = k / v.k;
v.x = cx - (cx - v.x) * r; v.y = cy - (cy - v.y) * r; v.k = k;
this.soon();
}
soon() { this.waits ||= requestAnimationFrame(() => { this.waits = 0; this.draw(); }); }
press(e) {
if (e.pointerType === 'mouse' && e.button !== 0) return;
this.svg.setPointerCapture(e.pointerId);
this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
this.moved = this.fingers.size > 1 || false;
}
move(e) {
const f = this.fingers.get(e.pointerId); if (!f) return;
const others = [...this.fingers.entries()].filter(([id]) => id !== e.pointerId).map(([, o]) => o);
const dx = e.clientX - f.x, dy = e.clientY - f.y;
if (Math.hypot(e.clientX - f.x0, e.clientY - f.y0) > 9) this.moved = true;
if (others.length) {
const o = others[0], before = Math.hypot(f.x - o.x, f.y - o.y), after = Math.hypot(e.clientX - o.x, e.clientY - o.y);
f.x = e.clientX; f.y = e.clientY; this.view.x += dx / 2; this.view.y += dy / 2;
if (before > 8) this.zoom(after / before, (f.x + o.x) / 2, (f.y + o.y) / 2);
return;
}
f.x = e.clientX; f.y = e.clientY;
if (this.moved) { this.view.x += dx; this.view.y += dy; this.soon(); }
}
release(e, done) {
if (!this.fingers.delete(e.pointerId) || !done || this.moved || this.fingers.size) return;
const space = this.near(e.clientX, e.clientY);
if (space >= 0) this.go(space);
}
near(cx, cy) {
for (const [dx, dy] of [[0, 0], [0, -12], [0, 12], [-12, 0], [12, 0], [-9, -20], [9, -20], [-20, 9], [20, 9]]) {
const el = document.elementFromPoint(cx + dx, cy + dy)?.closest?.('.room');
if (el) return +el.dataset.space;
}
return -1;
}
}
