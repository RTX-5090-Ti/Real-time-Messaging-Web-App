import { fork } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { request } from '@playwright/test';

export default async function setup(config) {
  let child, actors;
  const stop = async () => {
    if (!child || child.exitCode !== null) return;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('E2E cleanup timed out; check leftover chat_e2e database')), 30000);
      child.once('exit', code => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error('E2E cleanup failed')); });
      child.send('stop');
    });
    console.log('E2E temporary database removed; local test servers stopped.');
  };
  try {
    if (process.env.E2E_TARGET === 'staging') {
      if (process.env.E2E_ALLOW_STAGING_WRITES !== '1' || !process.env.E2E_ACCOUNTS_FILE) throw new Error('Staging requires E2E_ALLOW_STAGING_WRITES=1 and E2E_ACCOUNTS_FILE');
      for (const value of [process.env.E2E_BASE_URL, process.env.E2E_API_URL]) {
        const url = new URL(value);
        if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('Staging URLs must be plain origins without credentials or paths');
        if (['real-time-messaging-web-app-nine.vercel.app', 'chat-app-backend-s9hk.onrender.com'].includes(url.hostname)) throw new Error('Production URLs are blocked');
        if (url.protocol !== 'https:') throw new Error('Staging requires HTTPS');
      }
      actors = JSON.parse(await readFile(process.env.E2E_ACCOUNTS_FILE, 'utf8'));
      console.log('Staging: explicitly supplied test accounts; no database deletion.');
    } else {
      if (process.env.E2E_TARGET && process.env.E2E_TARGET !== 'local') throw new Error('E2E_TARGET must be local or staging');
      process.env.E2E_API_URL = 'http://localhost:5174'; process.env.E2E_BASE_URL = 'http://localhost:4174';
      child = fork(fileURLToPath(new URL('../../../back-end/scripts/e2e-server.mjs', import.meta.url)), [], {
        env: { ...process.env, E2E_HARNESS: '1', E2E_PROJECTS: JSON.stringify(config.projects.map(p => p.name)) },
        stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
      });
      actors = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('E2E startup timeout (database or local ports)')), 180000);
        let startupLog = '';
        child.stderr.on('data', data => { startupLog += String(data).replace(/mongodb(?:\+srv)?:\/\/\S+/g, '[redacted database URI]'); });
        child.once('exit', () => { clearTimeout(timer); reject(new Error(`E2E server stopped before ready: ${startupLog.slice(-2000)}`)); });
        child.on('message', message => {
          if (message.type === 'progress') console.log(`E2E: ${message.stage}`);
          if (message.type === 'ready') { clearTimeout(timer); console.log(`Isolated database: ${message.dbName}`); resolve(message.actors); }
          if (message.type === 'startup-error') { clearTimeout(timer); reject(new Error(`E2E startup failed: ${message.code} (${message.reason}); check database access and ports 4174/5174`)); }
        });
      });
    }
    const emails = new Set();
    for (const project of config.projects) {
      const group = actors[project.name];
      if (!group?.a || !group?.b || !group?.c || !group.conversationId) throw new Error(`Missing actors for ${project.name}`);
      for (const role of ['a', 'b', 'c']) {
        const actor = group[role];
        if (!actor.id || !actor.name || !actor.email || !actor.password) throw new Error(`Incomplete test actor: ${project.name}/${role}`);
        const email = actor.email.toLowerCase();
        if (emails.has(email)) throw new Error('Each project and role must use a distinct test account');
        emails.add(email);
      }
      for (const role of ['a', 'b']) {
        const client = await request.newContext({ baseURL: process.env.E2E_API_URL, extraHTTPHeaders: { Origin: process.env.E2E_BASE_URL } });
        try {
          const response = await client.post('/auth/login', { data: { email: group[role].email, password: group[role].password } });
          if (!response.ok()) throw new Error(`Test login failed for ${project.name}/${role}: HTTP ${response.status()}`);
          const loggedIn = await response.json();
          if (String(loggedIn.user?.id) !== String(group[role].id)) throw new Error(`Test actor ID mismatch: ${project.name}/${role}`);
          group[role].state = await client.storageState();
        } finally { await client.dispose(); }
      }
    }
    process.env.E2E_ACTORS = JSON.stringify(actors);
    return stop;
  } catch (error) {
    try { await stop(); } catch (cleanupError) { throw new AggregateError([error, cleanupError], 'E2E startup and cleanup failed'); }
    throw error;
  }
}
