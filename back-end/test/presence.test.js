import test from "node:test";
import assert from "node:assert/strict";
import { createPresenceTracker } from "../src/sockets/presence.js";

function setup() {
  let time = 1000000, next = 0;
  const timers = new Map(), events = [], writes = [];
  const tracker = createPresenceTracker({
    emit: p => events.push(p), persist: (id, at) => writes.push({ id, at: at.getTime() }),
    now: () => time, schedule: fn => { timers.set(++next, fn); return next; },
    unschedule: id => timers.delete(id),
  });
  return { tracker, events, writes, advance: ms => { time += ms; },
    expire: () => { for (const [id, fn] of timers) { timers.delete(id); fn(); } } };
}
test("online is immediate; last tab gets grace and persists last seen", async () => {
  const { tracker: p, events, writes, advance, expire } = setup();
  p.connect("u", "a"); p.connect("u", "b");
  assert.deepEqual(events, [{ userId: "u", online: true }]);
  p.disconnect("u", "a", "client namespace disconnect");
  expire(); assert.deepEqual(p.onlineIds(), ["u"]);
  advance(5000); p.disconnect("u", "b", "client namespace disconnect");
  assert.deepEqual(p.onlineIds(), ["u"]); assert.equal(events.length, 1);
  expire(); assert.deepEqual(p.onlineIds(), []);
  assert.equal(events[1].online, false);
  assert.equal(Date.parse(events[1].lastSeenAt), 1005000);
  await Promise.resolve(); assert.equal(writes.at(-1).at, 1005000);
});
test("reconnecting during grace cancels offline without flicker", () => {
  const { tracker: p, events, expire } = setup();
  p.connect("u", "a"); p.disconnect("u", "a", "transport close");
  p.connect("u", "b"); expire();
  assert.equal(events.length, 1); assert.deepEqual(p.onlineIds(), ["u"]);
  p.disconnect("u", "b", "transport close"); expire();
  p.connect("u", "c"); assert.equal(events.at(-1).online, true);
  p.dispose(); expire(); assert.deepEqual(p.onlineIds(), []);
});
test("heartbeats checkpoint once a minute; timeout uses last confirmed activity", async () => {
  const { tracker: p, writes, events, advance, expire } = setup();
  p.connect("u", "a");
  advance(25000); p.touch("u"); advance(25000); p.touch("u");
  await Promise.resolve(); assert.equal(writes.length, 1);
  advance(25000); p.touch("u");
  await Promise.resolve(); assert.equal(writes.length, 2);
  advance(45000); p.disconnect("u", "a", "ping timeout"); expire();
  assert.equal(Date.parse(events.at(-1).lastSeenAt), 1075000);
});

test("stays online at 25 seconds and turns offline at one minute since last activity", () => {
  let time = 1000000;
  let pending;
  const events = [];
  const p = createPresenceTracker({
    now: () => time, emit: event => events.push(event), persist: () => {},
    schedule: (fn, delay) => { pending = { fn, due: time + delay }; return 1; },
    unschedule: () => { pending = null; },
  });
  p.connect("u", "a");
  time += 25000;
  p.disconnect("u", "a", "transport close");
  assert.deepEqual(p.onlineIds(), ["u"]);
  assert.equal(events.length, 1);
  assert.equal(pending.due, 1060000);
  time = 1059999;
  assert.ok(time < pending.due);
  assert.deepEqual(p.onlineIds(), ["u"]);
  time++;
  pending.fn();
  assert.deepEqual(p.onlineIds(), []);
  assert.equal(events.at(-1).online, false);
  assert.equal(time - Date.parse(events.at(-1).lastSeenAt), 60000);
});
