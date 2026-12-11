#!/usr/bin/env node
// Deterministic frame renderer: drives a three.js scene in headless Chrome over CDP,
// calls window.renderFrame(t) once per frame, screenshots it, then encodes with ffmpeg.
import fs from 'node:fs'; import path from 'node:path'; import {spawn, execFileSync} from 'node:child_process';
const A = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => { if (v.startsWith('--')) a.push([v.slice(2), arr[i+1] && !arr[i+1].startsWith('--') ? arr[i+1] : true]); return a; }, []));
const scene = path.resolve(A.scene || '.'), out = path.resolve(A.out || 'frames');
const root = A.root ? path.resolve(A.root) : scene;
const pagePath = A.root ? '/' + path.relative(root, scene).split(path.sep).join('/') + '/index.html' : '/index.html';
const fps = +(A.fps || 24), dur = +(A.dur || 6), W = +(A.w || 540), H = +(A.h || 960);
const from = +(A.from || 0), to = A.to ? +A.to : null;
const port = 9222 + Math.floor(Math.random() * 200), httpPort = 8100 + (port % 500);
const chrome = A.chrome || 'google-chrome';
fs.mkdirSync(out, {recursive: true});
if (!A.keep) for (const f of fs.readdirSync(out)) if (f.endsWith('.png')) fs.unlinkSync(path.join(out, f));
const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], {cwd: root, stdio: 'ignore'});
const browser = spawn(chrome, ['--headless=new', '--no-sandbox', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--window-size=${W + 200},${H + 300}`, 'about:blank'], {stdio: 'ignore'});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const kill = () => { try { browser.kill('SIGKILL'); } catch {} try { server.kill('SIGKILL'); } catch {} };
process.on('exit', kill);
try {
  let list;
  for (let i = 0; i < 40; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); break; } catch { await sleep(250); } }
  if (!list) throw new Error('chrome did not expose a debugging port');
  const page = list.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({id: i, method, params})); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {width: W, height: H, deviceScaleFactor: 1, mobile: false});
  await send('Page.navigate', {url: `http://127.0.0.1:${httpPort}${pagePath}`});
  let ready = false;
  for (let i = 0; i < 100; i++) { await sleep(200); const r = await send('Runtime.evaluate', {expression: 'window.READY===true', returnByValue: true}); if (r.result?.result?.value === true) { ready = true; break; } }
  const err = await send('Runtime.evaluate', {expression: 'window.__err||""', returnByValue: true});
  const errText = err.result?.result?.value;
  if (!ready || errText) throw new Error(`scene failed: ${errText || 'never set window.READY'}`);
  const total = Math.round(fps * dur), frames = to === null ? total : Math.min(to, total), t0 = Date.now();
  for (let f = from; f < frames; f++) {
    const t = f / fps;
    const r = await send('Runtime.evaluate', {expression: `window.renderFrame(${t.toFixed(4)})`, awaitPromise: true});
    if (r.result?.exceptionDetails) throw new Error('renderFrame threw at t=' + t);
    const s = await send('Page.captureScreenshot', {format: 'png', fromSurface: true});
    fs.writeFileSync(path.join(out, `f_${String(f).padStart(5, '0')}.png`), Buffer.from(s.result.data, 'base64'));
    if (f % 12 === 0) process.stdout.write(`\r${f}/${frames}`);
  }
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`\rframes ${from}-${frames - 1} of ${total} at ${W}x${H} in ${secs}s (${((frames - from) / secs).toFixed(1)} fps)`);
  if (!A['no-encode']) {
    const mp4 = path.join(out, '..', `${path.basename(out)}.mp4`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(out, 'f_%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'medium', mp4], {stdio: 'inherit'});
    console.log('encoded', mp4);
  }
  ws.close();
} finally { kill(); }
