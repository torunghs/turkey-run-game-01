// Screenshot driver for Turkey Run (Node stdlib only): opens a staged
// ?shot= scene in headless Chrome over CDP, waits for window.__shotReady,
// captures a 1280x720 JPEG. Usage: node shot.mjs <url> <out.jpg>
import { writeFileSync } from 'node:fs';

const [url, out] = process.argv.slice(2);
if (!url || !out) throw new Error('usage: node shot.mjs <url> <out.jpg>');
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
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.id && waiting.has(data.id)) {
    waiting.get(data.id)(data);
    waiting.delete(data.id);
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
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
}

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
const deadline = Date.now() + 25000;
let ready = false;
while (Date.now() < deadline) {
  await new Promise((r) => setTimeout(r, 300));
  try {
    ready = await evalJs('!!window.__shotReady');
  } catch {
    ready = false;
  }
  if (ready) break;
}
if (!ready) throw new Error('shot never became ready: ' + url);
const errors = await evalJs('(window.__errors||[]).join("\\n")');
await new Promise((r) => setTimeout(r, 400));
const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 84 });
if (shot.error) throw new Error(JSON.stringify(shot.error));
writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
console.log(`wrote ${out}${errors ? ' ERRORS: ' + errors : ''}`);
ws.close();
process.exit(0);
