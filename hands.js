const MOUSE = .0021, FINGER = .0046;
const REACH = 54, DEAD = 5, HURRY = 1.45;
const WALKS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] };
const RISES = { Space: 1, KeyC: -1, ControlLeft: -1, ControlRight: -1 };
const TURNS = { ArrowLeft: -1, ArrowRight: 1, KeyQ: -1, KeyE: 1 };
export class Hands {
constructor(canvas, castle, does) {
Object.assign(this, { canvas, castle, does, down: new Set(), fingers: new Map(), resting: false, begun: false, rising: 0, turning: 0 });
this.stick = document.getElementById('stick');
this.body = document.body;
this.touch(matchMedia('(hover: none) and (pointer: coarse)').matches);
addEventListener('keydown', e => this.key(e, true));
addEventListener('keyup', e => this.key(e, false));
canvas.addEventListener('pointerdown', e => this.press(e));
addEventListener('pointermove', e => this.move(e));
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => this.release(e, type === 'pointerup'));
document.addEventListener('mousemove', e => { if (this.locked()) this.look(e.movementX, e.movementY, MOUSE); });
document.addEventListener('pointerlockchange', () => { this.fingers.clear(); this.keys(); });
addEventListener('blur', () => this.let_go());
document.addEventListener('visibilitychange', () => { if (document.hidden) this.let_go(); });
for (const [id, way] of [['up', 1], ['down', -1]]) {
const button = document.getElementById(id);
const set = on => e => { e.preventDefault(); button.classList.toggle('held', on); this.rising = on ? way : 0; this.keys(); };
button.addEventListener('pointerdown', e => { set(true)(e); });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, set(false));
}
}
rest(on) {
this.resting = on;
if (on) { this.let_go(); if (this.locked()) document.exitPointerLock(); }
}
locked() { return document.pointerLockElement === this.canvas; }
touch(on) { this.body.classList.toggle('touch', on); }
begin() { if (!this.begun) { this.begun = true; this.does.begun(); } }
let_go() {
this.down.clear(); this.fingers.clear(); this.rising = 0;
this.stick.classList.remove('held', 'fast');
for (const id of ['up', 'down']) document.getElementById(id).classList.remove('held');
this.castle.go(0, 0); this.castle.fast(false); this.castle.rise(0); this.turning = 0;
}
key(e, on) {
if (e.metaKey || e.altKey) { if (this.down.size) this.let_go(); return; }
if (this.resting) return;
if (!on) { if (this.down.delete(e.code)) this.keys(); return; }
if (e.ctrlKey && !RISES[e.code] && !WALKS[e.code]) return;
if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter')) return;
const known = WALKS[e.code] || RISES[e.code] || TURNS[e.code] || e.code.startsWith('Shift');
if (known) {
e.preventDefault();
if (!e.repeat) { this.touch(false); this.down.add(e.code); this.keys(); }
if (WALKS[e.code]) this.begin();
} else if (!e.repeat) {
if (e.code === 'KeyM') { e.preventDefault(); this.does.plan(); }
if (e.code === 'KeyF') this.does.fly();
if (e.code === 'KeyI') this.does.tell();
}
}
keys() {
let x = 0, y = 0, rise = this.rising, turn = 0;
const locked = this.locked();
for (const code of this.down) {
const way = WALKS[code];
if (way) { x += way[0]; y += way[1]; }
rise += RISES[code] || 0;
if (TURNS[code]) { if (locked && code.startsWith('Arrow')) x += TURNS[code]; else turn += TURNS[code]; }
}
if (![...this.fingers.values()].some(f => f.walks)) {
this.castle.go(Math.sign(x), Math.sign(y));
this.castle.fast(this.down.has('ShiftLeft') || this.down.has('ShiftRight'));
}
this.castle.rise(Math.max(-1, Math.min(1, rise)));
const still = !this.turning; this.turning = Math.sign(turn);
if (this.turning && still) this.turn();
}
turn() {
let speed = 0, last = performance.now();
const step = t => {
const dt = Math.min(.05, (t - last) / 1000); last = t;
speed += (this.turning * 1.5 - speed) * (1 - Math.exp(-dt / .09));
if (Math.abs(speed) < .01 && !this.turning) return;
this.castle.turn(speed * dt, 0);
requestAnimationFrame(step);
};
requestAnimationFrame(step);
}
look(x, y, by) { this.castle.turn(x * by, -y * by); }
press(e) {
if (this.resting) return;
const touch = e.pointerType !== 'mouse';
if (touch) e.preventDefault(); else if (e.button !== 0) return;
this.touch(touch);
this.canvas.focus({ preventScroll: true });
const busy = [...this.fingers.values()].some(f => f.walks);
const walks = touch && !busy && e.clientX < innerWidth * .45;
const f = { walks, touch, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: 0, t: performance.now() };
this.fingers.set(e.pointerId, f);
try { this.canvas.setPointerCapture(e.pointerId); } catch { /* the finger is gone already */ }
if (walks) { this.place(f); this.stick.classList.add('held'); }
}
move(e) {
const f = this.fingers.get(e.pointerId);
if (!f || (this.locked() && !f.touch)) return;
f.far = Math.max(f.far, Math.hypot(e.clientX - f.x0, e.clientY - f.y0));
if (!f.walks) { this.look(e.clientX - f.x, e.clientY - f.y, f.touch ? FINGER : MOUSE * 1.4); if (f.far > 24) this.begin(); }
f.x = e.clientX; f.y = e.clientY;
if (f.walks) this.place(f);
}
place(f) {
let x = f.x - f.x0, y = f.y - f.y0;
const far = Math.hypot(x, y), most = REACH * 1.7;
if (far > most) { f.x0 += x * (1 - most / far); f.y0 += y * (1 - most / far); x = f.x - f.x0; y = f.y - f.y0; }
const long = Math.min(far, most), pace = Math.max(0, Math.min(1, (long - DEAD) / (REACH - DEAD))) ** 1.3;
this.castle.go(far ? x / long * pace : 0, far ? -y / long * pace : 0);
const fast = long > REACH * HURRY;
this.castle.fast(fast);
this.stick.classList.toggle('fast', fast);
this.stick.style.transform = `translate(${f.x0}px, ${f.y0}px)`;
const knob = Math.min(1, REACH / Math.max(long, 1));
this.stick.firstElementChild.style.transform = `translate(${x * knob}px, ${y * knob}px)`;
if (pace > .2) this.begin();
}
release(e, done) {
const f = this.fingers.get(e.pointerId);
if (!f) return;
this.fingers.delete(e.pointerId);
if (f.walks) { this.stick.classList.remove('held', 'fast'); this.castle.go(0, 0); this.castle.fast(false); this.keys(); }
const tapped = done && f.far < 9 && performance.now() - f.t < 350;
if (tapped && f.touch) this.does.ask();
if (tapped && !f.touch && !this.locked()) this.lock();
}
async lock() {
if (!this.canvas.requestPointerLock) return;
try { await this.canvas.requestPointerLock({ unadjustedMovement: true }); }
catch (e) { if (e.name === 'NotSupportedError') try { await this.canvas.requestPointerLock(); } catch { /* looking by dragging still works */ } }
this.begin();
}
}
