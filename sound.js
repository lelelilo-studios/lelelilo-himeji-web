const RATE = 48000, AHEAD = [.045, .16];
export class Sound {
constructor(castle, button) {
Object.assign(this, { castle, button, on: true, owed: 0, held: 0, ahead: AHEAD[0], begun: 0 });
if (!castle.sounds()) { button.hidden = true; return; }
try { this.on = localStorage.getItem('sound') !== 'off'; } catch { /* a private window */ }
this.tell();
button.addEventListener('click', () => { this.on = !this.on; try { localStorage.setItem('sound', this.on ? 'on' : 'off'); } catch { /* a private window */ } this.tell(); this.begin(); });
for (const type of ['pointerup', 'keydown']) addEventListener(type, () => this.begin(), { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) this.context?.suspend(); else if (this.on) this.context?.resume(); });
}
tell() {
this.button.setAttribute('aria-pressed', String(this.on));
this.volume?.gain.setTargetAtTime(this.on ? 1 : 0, this.context.currentTime, .08);
if (!this.on) setTimeout(() => { if (!this.on) this.context?.suspend(); }, 500);
}
async begin() {
if (this.context) { if (this.on && this.context.state !== 'running') this.context.resume(); return; }
if (!this.on) return;
try {
this.context = new AudioContext({ sampleRate: RATE, latencyHint: 'interactive' });
await this.context.audioWorklet.addModule('ear.js?v=c17ac87');
const ear = new AudioWorkletNode(this.context, 'ear', { outputChannelCount: [2] });
this.volume = this.context.createGain();
ear.connect(this.volume).connect(this.context.destination);
ear.port.onmessage = e => { this.held = e.data[0]; this.gap(e.data[1]); };
this.ear = ear;
} catch (e) { console.warn('no sound', e); }
}
gap(samples) {
const now = performance.now();
if (samples && now - this.begun > 1500 && now - this.last < 250) this.ahead = Math.min(AHEAD[1], this.ahead * 1.25);
}
follow() {
if (!this.ear || this.context.state !== 'running') return;
this.begun ||= performance.now(); this.last = performance.now();
const lacks = this.ahead * RATE - this.held;
const made = this.castle.hear(Math.max(0, Math.round(lacks - this.owed)));
this.owed = Math.max(0, Math.round(lacks));
if (made.length) { this.held += made.length / 2; this.owed = 0; this.ear.port.postMessage(made, [made.buffer]); }
}
}
