import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { existsSync } from 'node:fs';

await mkdir('.work', { recursive: true });
const run = (args, env = process.env) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, args, { stdio: 'inherit', env });
  child.on('error', reject);
  child.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`Process exited with code ${code}`)));
});
await run(['node_modules/vite/bin/vite.js', 'build']);
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverOutput = '';
server.stdout.on('data', (data) => { serverOutput += data; });
server.stderr.on('data', (data) => { serverOutput += data; });

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    if (server.exitCode !== null) throw new Error(serverOutput || 'Vite exited early');
    try {
      const response = await fetch('http://127.0.0.1:4173/');
      if (response.ok) { ready = true; break; }
    } catch { /* Wait for Vite to start. */ }
    await delay(250);
  }
  if (!ready) throw new Error(`Vite did not start. ${serverOutput}`);
  await run(['scripts/check-browser.mjs']);
  if (process.argv.includes('--lighthouse')) {
    const windowsChrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    const chromePath = process.env.CHROME_PATH || (existsSync(windowsChrome) ? windowsChrome : '');
    await run(['node_modules/lighthouse/cli/index.js', 'http://127.0.0.1:4173/',
      ...(chromePath ? [`--chrome-path=${chromePath}`] : []),
      '--chrome-flags=--headless=new --no-sandbox', '--output=json',
      '--output-path=.work/lighthouse.json', '--quiet']);
  }
} finally {
  server.kill();
}
