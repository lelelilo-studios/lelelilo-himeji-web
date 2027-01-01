const seconds = () => performance.now() / 1000;
class Yard {
constructor(castle, { first, phone, base, me = 0, of = 1, begin }, hand) {
this.mason = new castle.Mason(new Uint8Array(first || 0), phone);
Object.assign(this, { base, hand, waits: 0 });
this.mason.open(me, of, begin.at, new Float32Array(begin.put), begin.hour, begin.aspect);
this.fetch();
}
hear({ stand, errand, online, alone }) {
if (alone) this.mason.alone();
if (stand) this.mason.stand(...stand, seconds());
if (errand) this.mason.told(errand);
if (online) this.mason.hurry();
this.fetch();
}
fetch() {
for (let next; (next = this.mason.fetches(seconds()));) this.one(...next);
const due = this.mason.due();
clearTimeout(this.waits);
if (due !== undefined) this.waits = setTimeout(() => { this.fetch(); this.woken?.(); }, Math.max(50, (due - seconds()) * 1000));
}
async one(pack, address) {
try {
const res = await fetch(new URL(address, this.base));
if (!res.ok) throw new Error(String(res.status));
this.mason.came(pack, new Uint8Array(await res.arrayBuffer()), seconds());
} catch { this.mason.failed(pack, seconds()); }
this.fetch();
this.woken?.();
}
work() {
const made = this.mason.work(seconds());
if (!made) return false;
if (/\.(webp|png|jpg)$/.test(made[5])) this.unpack(made); else this.hand(made);
if (made[1] >= 2) this.fetch();
return true;
}
async unpack(made) {
let picture;
try { picture = await createImageBitmap(new Blob([made[4]]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) { console.warn(made[5], e); }
this.hand([...made, picture]);
}
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
let yard = null, turning = false;
const heard = [], bell = new MessageChannel();
const turn = () => {
if (turning || !yard) return;
turning = true; bell.port2.postMessage(0);
};
bell.port1.onmessage = () => {
turning = false;
try { if (yard.work()) turn(); } catch (e) { yard = null; self.postMessage({ failed: String(e && e.message || e) }); }
};
self.onmessage = async ({ data }) => {
if (!data.module) { if (yard) { yard.hear(data); turn(); } else heard.push(data); return; }
try {
const castle = await import(data.glue);
await castle.default({ module_or_path: data.module });
const made = new Yard(castle, data, made => self.postMessage({ made }, made[6] ? [made[4].buffer, made[6]] : [made[4].buffer]));
made.woken = turn;
yard = made;
heard.splice(0).forEach(data => yard.hear(data));
turn();
} catch (e) { self.postMessage({ failed: String(e && e.message || e) }); }
};
}
const yards = phone => {
const cores = navigator.hardwareConcurrency || 4;
return phone || navigator.deviceMemory < 8 ? (cores > 3 ? 2 : 1) : Math.min(4, Math.max(2, Math.floor(cores * .4)));
};
export class Pieces {
constructor(module, { glue, first, phone, base, begin, worker = true, count = 0 }) {
Object.assign(this, { castle: null, phone, first: first || undefined, base, begin, way: 'none', stood: null, told: 0, yard: null, workers: [], early: [], made: [] });
addEventListener('online', () => this.tell({ online: true }));
if (!worker) { this.way = 'page'; return; }
const of = count || yards(phone);
try {
for (let me = 0; me < of; me++) {
const one = new Worker(new URL('./mason.js?v=c17ac87', import.meta.url), { type: 'module', name: `mason ${me + 1}` });
one.onmessage = ({ data }) => {
if (data.made) this.land(me, data.made);
else if (data.failed) this.gone(me, data.failed);
};
one.onerror = e => this.gone(me, e.message || 'it could not start');
this.workers.push(one); this.made.push(0);
one.postMessage({ module, glue, first, phone, base, begin, me, of });
}
this.way = 'worker';
} catch (e) { this.gone(0, e.message); }
}
follow(castle) {
this.castle = castle;
if (this.way === 'page') this.here();
this.early.splice(0).forEach(([me, made]) => this.land(me, made));
const turn = t => { this.turn(t); requestAnimationFrame(turn); };
requestAnimationFrame(turn);
}
land(me, made) {
if (!this.castle) { this.early.push([me, made]); return; }
if (!this.made[me]++) performance.mark(`mason ${me + 1}`);
this.castle.land(me, ...made);
}
gone(me, why) {
console.warn(`Mason ${me + 1} stopped:`, why);
if (me > 0) { this.alone(); return; }
if (this.made[0]) return;
this.workers.splice(0).forEach(worker => worker.terminate());
this.way = 'page';
if (this.castle) this.here();
}
alone() {
const helpers = this.workers.splice(1);
helpers.forEach(worker => worker.terminate());
if (helpers.length) this.tell({ alone: true });
}
here() {
if (this.yard) return;
this.yard = new Yard(this.castle, this, made => this.castle.land(0, ...made));
this.first = null;
if (this.stood) this.yard.hear({ stand: this.stood });
}
tell(data) { if (this.yard) this.yard.hear(data); else for (const worker of this.workers) worker.postMessage(data); }
turn(t) {
const now = this.castle.now();
if (now.length) {
const s = this.stood, x = now[0], y = now[1], z = now[2], hour = now[6];
if (!s || Math.hypot(x - s[0], (y - s[1]) * 3, z - s[2]) > .8 || (Math.abs(hour - s[3]) > .001 && t - this.told > 100)) {
this.stood = [x, y, z, hour]; this.told = t;
this.tell({ stand: this.stood });
}
const errand = this.castle.errand();
if (errand) this.tell({ errand });
}
if (this.yard) { const until = performance.now() + 4; while (performance.now() < until && this.yard.work()); }
}
}
