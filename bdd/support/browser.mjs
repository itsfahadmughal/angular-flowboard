import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { BeforeAll, AfterAll, Before, After, setDefaultTimeout, Status } from '@cucumber/cucumber';
import { chromium } from '@playwright/test';

const origin = 'http://127.0.0.1:4300';
let server;
let browser;

setDefaultTimeout(20_000);

async function startServer() {
  // Do not accidentally run against a server left over from another project.
  const alreadyRunning = await fetch(origin, { signal: AbortSignal.timeout(1000) })
    .then(() => true, () => false);
  if (alreadyRunning) throw new Error(`Cucumber port is already in use: ${origin}`);

  server = spawn(process.execPath, [
    'node_modules/@angular/cli/bin/ng.js', 'serve', '--host', '127.0.0.1', '--port', '4300',
  ], { stdio: 'inherit' });

  let spawnError;
  server.on('error', error => { spawnError = error; });
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (spawnError) throw spawnError;
    if (server.exitCode !== null) throw new Error(`Angular server exited: ${server.exitCode}`);
    const ready = await fetch(origin, { signal: AbortSignal.timeout(1000) })
      .then(response => response.ok, () => false);
    if (ready) return;
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  throw new Error('Angular server did not start within 60 seconds');
}

async function stopServer() {
  if (!server?.pid || server.exitCode !== null || server.signalCode !== null) return;
  const exited = once(server, 'exit');
  server.kill('SIGTERM');
  const forceQuit = setTimeout(() => server.kill('SIGKILL'), 5000);
  try { await exited; } finally { clearTimeout(forceQuit); }
}

BeforeAll({ timeout: 90_000 }, async () => {
  try {
    await startServer();
    browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    });
  } catch (error) {
    await stopServer();
    throw error;
  }
});

Before(async function () {
  this.context = await browser.newContext({ baseURL: origin });
  this.page = await this.context.newPage();
});

After(async function ({ result }) {
  try {
    if (result?.status === Status.FAILED && this.page) {
      await this.attach(await this.page.screenshot(), 'image/png');
    }
  } finally {
    await this.context?.close();
  }
});

AfterAll({ timeout: 15_000 }, async () => {
  try { await browser?.close(); } finally { await stopServer(); }
});
