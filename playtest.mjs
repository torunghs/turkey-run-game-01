// Headless playtest for Turkey Run (Node stdlib only): drives the real
// game in headless Chrome over CDP with real keyboard input, plays with
// the in-game autopilot (?auto=1), and reports the live state plus any
// console errors. Usage: node playtest.mjs <base-url> <seconds>
import { writeFileSync } from 'node:fs';

const [base, secondsArg] = process.argv.slice(2);
const seconds = Number(secondsArg || 30);
const port = process.env.CDP_PORT || '9222';

async function json(path) {
  const res = await fetch(`http://127.0.0.1:${port}${path}`);
  return res.json();
}
const targets = await json('/json/list');
const page = targets.find((t) => t.type === 'page');
if (!page) throw new Error('no page target in headless Chrome');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});
let id = 0;
const waiting = new Map();
const consoleErrors = [];
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.id && waiting.has(data.id)) {
    waiting.get(data.id)(data);
    waiting.delete(data.id);
  }
  if (data.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(JSON.stringify(data.params.exceptionDetails).slice(0, 300));
  }
  if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') {
    consoleErrors.push(data.params.args.map((a) => a.value || a.description || '').join(' ').slice(0, 300));
  }
};
function send(method, params = {}) {
  const mid = ++id;
  return new Promise((resolve) => {
    waiting.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
}
async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true });
  return r.result?.result?.value;
}
async function key(type, code, keyName) {
  await send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: code === 'Space' ? 32 : 0 });
}

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${base}/?auto=1&seed=7` });
await new Promise((r) => setTimeout(r, 1500));
// Start the run with a real Space keypress.
await key('keyDown', 'Space', ' ');
await key('keyUp', 'Space', ' ');
const started = await evalJs('window.__turkey.screen');
console.log('screen after Space:', started);

const samples = [];
const t0 = Date.now();
while (Date.now() - t0 < seconds * 1000) {
  await new Promise((r) => setTimeout(r, 2000));
  const s = await evalJs('JSON.stringify(window.__turkey)');
  samples.push(s);
  console.log(s);
  const parsed = JSON.parse(s);
  if (parsed.screen === 'escaped' || parsed.screen === 'caught') break;
}
const final = JSON.parse(samples[samples.length - 1]);
console.log('console errors:', consoleErrors.length ? consoleErrors.join(' | ') : 'none');
const pass =
  final.screen === 'play' || final.screen === 'escaped'
    ? final.score > 0 && final.distance > 50 && consoleErrors.length === 0
    : false;
console.log(pass ? 'PLAYTEST PASS' : 'PLAYTEST FAIL');
process.exit(pass ? 0 : 1);
