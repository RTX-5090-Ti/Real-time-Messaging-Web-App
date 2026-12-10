// Test-only harness; never imported by the application server.
import dotenv from 'dotenv';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { Server } from 'socket.io';
if (!process.send || process.env.E2E_HARNESS !== '1') throw new Error('Launch through Playwright only');
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
const dbName = `chat_e2e_${randomUUID().replaceAll('-', '').slice(0, 24)}`;
Object.assign(process.env, { NODE_ENV: 'development', CLIENT_ORIGIN: 'http://localhost:4174', JWT_SECRET: randomUUID(),
  COOKIE_NAME: 'e2e_access', REFRESH_COOKIE_NAME: 'e2e_refresh', VITE_API_URL: 'http://localhost:5174', VITE_SOCKET_URL: 'http://localhost:5174' });
let io, vite, stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  try {
    await vite?.close();
    if (io) await new Promise(resolve => io.close(resolve));
    if (mongoose.connection.readyState === 1) {
      if (mongoose.connection.name !== dbName || !/^chat_e2e_[a-f0-9]{24}$/.test(dbName)) throw new Error('Unsafe cleanup target');
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
    process.exit(0);
  } catch { process.exit(1); }
}
process.on('message', message => { if (message === 'stop') stop(); });
process.on('disconnect', stop);
process.on('SIGTERM', stop);
try {
  const uri = process.env.E2E_MONGO_URI || process.env.MONGO_URI;
  if (!uri) throw new Error('Missing database connection');
  await mongoose.connect(uri, { dbName, autoIndex: false, serverSelectionTimeoutMS: 15000 });
  process.send({ type: 'progress', stage: 'Database connected' });
  const { default: app } = await import('../src/app.js');
  const { initSocket } = await import('../src/sockets/index.js');
  const { setIO } = await import('../src/sockets/io.js');
  const { corsOptions } = await import('../src/middlewares/csrf.js');
  const { default: User } = await import('../src/models/User.js');
  const { default: Conversation } = await import('../src/models/Conversation.js');
  const { default: Message } = await import('../src/models/Message.js');
  await Promise.all(Object.values(mongoose.models).map(model => model.createIndexes()));
  process.send({ type: 'progress', stage: 'Indexes created' });
  const actors = {};
  for (const project of JSON.parse(process.env.E2E_PROJECTS)) {
    process.send({ type: 'progress', stage: `Seeding ${project}` });
    const accounts = [];
    for (const role of ['A', 'B', 'C']) {
      const password = randomUUID() + 'aA1!';
      const email = `e2e-${randomUUID()}@example.test`;
      const user = await User.create({ name: `E2E ${project} ${role}`, email, passwordHash: await bcrypt.hash(password, 10) });
      accounts.push({ id: String(user._id), name: user.name, email, password });
    }
    const [a, b, c] = accounts;
    await User.updateOne({ _id: a.id }, { $set: { friends: [b.id] } });
    await User.updateOne({ _id: b.id }, { $set: { friends: [a.id] } });
    const conversation = await Conversation.create({ type: 'direct', directKey: [a.id, b.id].sort().join('_'),
      members: [a.id, b.id], participants: [{ userId: a.id }, { userId: b.id }] });
    await Message.insertMany(Array.from({ length: 45 }, (_, index) => ({ conversationId: conversation._id,
      senderId: index % 2 ? a.id : b.id, text: `E2E history ${index}: Scrollable conversation fixture.`,
      createdAt: new Date(Date.now() - (45 - index) * 60000) })));
    actors[project] = { a, b, c, conversationId: String(conversation._id) };
  }
  const server = http.createServer(app);
  io = new Server(server, { cors: corsOptions }); setIO(io); initSocket(io);
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(5174, 'localhost', resolve); });
  const { createServer } = await import('../../front-end/node_modules/vite/dist/node/index.js');
  vite = await createServer({ root: fileURLToPath(new URL('../../front-end', import.meta.url)),
    server: { host: 'localhost', port: 4174, strictPort: true },
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL),
      'import.meta.env.VITE_SOCKET_URL': JSON.stringify(process.env.VITE_SOCKET_URL) } });
  await vite.listen();
  process.send({ type: 'ready', actors, dbName });
} catch (error) {
  process.send?.({ type: 'startup-error', code: error.code || error.name,
    reason: String(error.message).replace(/mongodb(?:\+srv)?:\/\/\S+/g, '[redacted database URI]') });
  await stop();
}
