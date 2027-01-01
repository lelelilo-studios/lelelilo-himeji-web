export function phoneSide() {
const root = document.documentElement;
const want = document.querySelector('meta[name="game-orientation"]')?.content || 'any';
const standalone = () => matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const request = root.requestFullscreen || root.webkitRequestFullscreen;
const quiet = new URLSearchParams(location.search).has('capture');
let lock = null;
async function awake() {
try { if (navigator.wakeLock && document.visibilityState === 'visible' && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch { /* not allowed: the screen may dim */ }
}
async function full() {
if (quiet || standalone() || isFull() || !request || !matchMedia('(pointer: coarse)').matches) { awake(); return; }
try {
await request.call(root, { navigationUI: 'hide' });
try { await screen.orientation.lock(want); } catch { /* the phone turns as it likes */ }
} catch { /* refused: the visit goes on in the page */ }
awake();
}
document.getElementById('lelelilo').addEventListener('pointerup', full, { passive: true });
document.addEventListener('visibilitychange', awake);
for (const type of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(type, e => { if (!e.target.closest?.('#sources')) e.preventDefault(); });
document.addEventListener('touchmove', e => { if (!e.target.closest?.('#sources, #rooms, #hour')) e.preventDefault(); }, { passive: false });
if (/iPhone|iPod/.test(navigator.userAgent) && !standalone() && !request && !quiet) {
let seen = false; try { seen = !!localStorage.getItem('fullscreen-note'); } catch { /* a private window */ }
if (!seen) setTimeout(() => {
const note = document.createElement('div');
note.id = 'note'; note.className = 'plate';
note.textContent = 'For the whole screen: Share, Add to Home Screen';
note.addEventListener('pointerup', () => note.remove());
document.body.append(note);
setTimeout(() => note.remove(), 7000);
try { localStorage.setItem('fullscreen-note', '1'); } catch { /* a private window */ }
}, 25000);
}
}
