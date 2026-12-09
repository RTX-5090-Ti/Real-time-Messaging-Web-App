// One tracker per Socket.IO server. Multiple server instances need shared presence storage.
export function createPresenceTracker({ emit, persist, graceMs = 60000,
  now = Date.now, schedule = setTimeout, unschedule = clearTimeout, onError = console.error }) {
  const users = new Map();
  const save = (id, at) => Promise.resolve().then(() => persist(id, new Date(at))).catch(onError);
  function connect(userId, socketId) {
    const id = String(userId);
    let entry = users.get(id);
    const wasOnline = !!entry;
    if (!entry) {
      entry = { sockets: new Set(), lastSeen: now(), savedAt: now(), timer: null };
      users.set(id, entry);
    }
    if (entry.timer) unschedule(entry.timer);
    entry.timer = null;
    entry.sockets.add(socketId);
    entry.lastSeen = now();
    if (!wasOnline) {
      save(id, entry.lastSeen);
      emit({ userId: id, online: true });
    }
  }
  function touch(userId) {
    const id = String(userId), entry = users.get(id);
    if (!entry?.sockets.size) return;
    entry.lastSeen = now();
    // Checkpoint confirmed heartbeats at most once a minute, including idle tabs.
    // A server restart can then recover a useful approximate last-seen time.
    if (entry.lastSeen - entry.savedAt >= 60000) {
      entry.savedAt = entry.lastSeen;
      save(id, entry.lastSeen);
    }
  }
  function disconnect(userId, socketId, reason) {
    const id = String(userId), entry = users.get(id);
    if (!entry || !entry.sockets.delete(socketId) || entry.sockets.size) return;
    if (["client namespace disconnect", "server namespace disconnect"].includes(reason)) entry.lastSeen = now();
    save(id, entry.lastSeen);
    entry.timer = schedule(() => {
      if (users.get(id) !== entry || entry.sockets.size) return;
      users.delete(id);
      emit({ userId: id, online: false, lastSeenAt: new Date(entry.lastSeen).toISOString() });
    // Keep the online snapshot until one minute after confirmed activity.
    // Heartbeat timeout detection may already have consumed part of that minute.
    }, Math.max(0, entry.lastSeen + graceMs - now()));
    entry.timer?.unref?.();
  }
  function dispose() {
    for (const entry of users.values()) if (entry.timer) unschedule(entry.timer);
    users.clear();
  }
  return { connect, touch, disconnect, onlineIds: () => [...users.keys()], dispose };
}
