registerProcessor('ear', class extends AudioWorkletProcessor {
constructor() { super(); this.parts = []; this.at = 0; this.held = 0; this.turn = 0; this.dry = 0; this.last = [0, 0]; this.port.onmessage = e => { this.parts.push(e.data); this.held += e.data.length / 2; }; }
process(_, [out]) {
const [left, right = left] = out;
for (let i = 0; i < left.length; i++) {
const part = this.parts[0];
if (part) {
this.last = [part[this.at], part[this.at + 1]]; this.at += 2; this.held--;
if (this.at >= part.length) { this.parts.shift(); this.at = 0; }
} else { this.last = [this.last[0] * .995, this.last[1] * .995]; this.dry++; }
left[i] = this.last[0]; right[i] = this.last[1];
}
if (++this.turn % 4 === 0) { this.port.postMessage([this.held, this.dry]); this.dry = 0; }
return true;
}
});
