import { describe, it, expect, vi } from "vitest";
import { createSessionClient, installSessionInterceptor } from "../src/api/sessionClient.js";

const expired = () => ({ response: { status: 401, data: { code: "ACCESS_EXPIRED" } } });
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };

describe("refresh coordination", () => {
  it("does not rotate tokens for a guest with no cookies", async () => {
    let failure;
    const raw = { get: vi.fn(), post: vi.fn() };
    const session = createSessionClient(raw, { notify: vi.fn() });
    const api = { interceptors: { response: { use: (_, reject) => { failure = reject; } } } };
    installSessionInterceptor(api, session);
    const error = { response: { status: 401, data: { code: "NO_SESSION" } }, config: { url: "/auth/me" } };
    await expect(failure(error)).rejects.toBe(error);
    await expect(session.refresh()).rejects.toMatchObject({ code: "SESSION_ENDED" });
    expect(raw.get).not.toHaveBeenCalled();
    expect(raw.post).not.toHaveBeenCalled();
  });
  it.each(["login", "register"])("does not announce %s success if HttpOnly cookies were not accepted", async action => {
    const raw = { post: vi.fn().mockResolvedValue({ data: { user: { id: "user" } } }),
      get: vi.fn().mockRejectedValue({ response: { status: 401, data: { code: "NO_SESSION" } } }) };
    const notify = vi.fn();
    const session = createSessionClient(raw, { notify });
    await expect(session.authenticate(`/auth/${action}`, {})).rejects.toMatchObject({ code: "AUTH_COOKIE_UNAVAILABLE" });
    expect(notify).not.toHaveBeenCalledWith("auth:started");
    expect(raw.post).toHaveBeenCalledTimes(1);
    await expect(session.refresh()).rejects.toMatchObject({ code: "SESSION_ENDED" });
    raw.get.mockResolvedValue({ data: { user: { id: "user" } } });
    await expect(session.authenticate("/auth/login", {})).resolves.toBeTruthy();
    expect(notify).toHaveBeenCalledWith("auth:started");
  });
  it("stops recovery when refresh returns 200 but its cookies remain unavailable", async () => {
    const raw = { get: vi.fn().mockRejectedValue(expired()), post: vi.fn().mockResolvedValue({ data: { ok: true } }) };
    const notify = vi.fn();
    const session = createSessionClient(raw, { notify });
    await expect(session.refresh()).rejects.toBeTruthy();
    await expect(session.refresh()).rejects.toMatchObject({ code: "SESSION_ENDED" });
    expect(raw.post).toHaveBeenCalledTimes(1);
    expect(notify).not.toHaveBeenCalledWith("auth:refreshed");
  });
  it("socket revocation and logout completion end the same session only once", async () => {
    const gate = deferred();
    const notify = vi.fn();
    const session = createSessionClient({ post: () => gate.promise }, { notify });
    session.started();
    const pending = session.logout();
    session.ended(); // Server emits auth:revoked before HTTP logout completes.
    const generation = session.generation();
    gate.resolve({ data: { ok: true } });
    await pending;
    session.ended(false); // Another tab broadcasts the same logout.
    expect(session.generation()).toBe(generation);
    expect(notify.mock.calls.filter(([name]) => name === "auth:ended")).toHaveLength(1);
    session.started();
    session.ended();
    expect(notify.mock.calls.filter(([name]) => name === "auth:ended")).toHaveLength(2);
  });
  it("ignores a late refresh failure from a previous login generation", async () => {
    let reject;
    const raw = { get: vi.fn().mockRejectedValue(expired()), post: vi.fn(() => new Promise((_, fail) => { reject = fail; })) };
    const notify = vi.fn();
    const session = createSessionClient(raw, { notify });
    const pending = session.refresh().catch(() => {});
    await vi.waitFor(() => expect(raw.post).toHaveBeenCalled());
    session.started();
    reject(expired());
    await pending;
    expect(notify).not.toHaveBeenCalledWith("auth:ended", expect.anything());
    raw.get.mockResolvedValue({});
    await expect(session.refresh()).resolves.toBeUndefined();
  });

  it("waits for refresh before login replaces cookies", async () => {
    const gate = deferred();
    const raw = { get: vi.fn().mockRejectedValue(expired()), post: vi.fn(path => path === "/auth/refresh" ? gate.promise : Promise.resolve({ data: { user: {} } })) };
    const session = createSessionClient(raw, { notify: vi.fn() });
    const pending = session.refresh().catch(() => {});
    await vi.waitFor(() => expect(raw.post).toHaveBeenCalledTimes(1));
    const login = session.authenticate("/auth/login", {});
    expect(raw.post).toHaveBeenCalledTimes(1);
    raw.get.mockResolvedValue({ data: { user: {} } });
    gate.resolve({});
    await Promise.all([pending, login]);
    expect(raw.post.mock.calls.map(call => call[0])).toEqual(["/auth/refresh", "/auth/login"]);
  });

  it("rejects stale responses without ending or retrying the new session", async () => {
    let request, success, failure;
    const session = createSessionClient({}, { notify: vi.fn() });
    const api = { interceptors: { request: { use: fn => { request = fn; } }, response: { use: (ok, fail) => { success = ok; failure = fail; } } } };
    installSessionInterceptor(api, session);
    const config = request({ url: "/messages" });
    session.started();
    expect(() => success({ config, data: {} })).toThrow("Session changed");
    await expect(failure({ ...expired(), config })).rejects.toMatchObject({ code: "STALE_SESSION" });
    expect(session.generation()).toBe(1);
  });
  it("concurrent requests in a tab share one refresh", async () => {
    const gate = deferred();
    const raw = { get: vi.fn().mockRejectedValueOnce(expired()).mockResolvedValue({}), post: vi.fn().mockReturnValue(gate.promise) };
    const notify = vi.fn();
    const session = createSessionClient(raw, { notify, lock: work => Promise.resolve().then(work) });
    const tasks = [session.refresh(), session.refresh(), session.refresh()];
    gate.resolve({ data: { ok: true } });
    await Promise.all(tasks);
    expect(raw.post).toHaveBeenCalledTimes(1);
    expect(raw.post).toHaveBeenCalledWith("/auth/refresh");
    expect(notify).toHaveBeenCalledWith("auth:refreshed");
  });

  it("two tabs using the shared lock recheck cookies and rotate only once", async () => {
    let queue = Promise.resolve();
    const lock = work => { const task = queue.then(work); queue = task.catch(() => {}); return task; };
    let valid = false;
    const raw = { get: vi.fn(async () => { if (!valid) throw expired(); return {}; }), post: vi.fn(async () => { valid = true; }) };
    const a = createSessionClient(raw, { notify: vi.fn(), lock });
    const b = createSessionClient(raw, { notify: vi.fn(), lock });
    await Promise.all([a.refresh(), b.refresh()]);
    expect(raw.post).toHaveBeenCalledTimes(1);
  });

  it("refresh rejection ends the session; network failure does not", async () => {
    const raw = { get: vi.fn().mockRejectedValue(expired()), post: vi.fn().mockRejectedValue({ response: { status: 401 } }) };
    const notify = vi.fn();
    const session = createSessionClient(raw, { notify, lock: work => Promise.resolve().then(work) });
    await expect(session.refresh()).rejects.toBeTruthy();
    expect(notify).toHaveBeenCalledWith("auth:ended", { broadcast: true });
    session.started(); notify.mockClear(); raw.post.mockRejectedValue(new Error("offline"));
    await expect(session.refresh()).rejects.toThrow("offline");
    expect(notify).not.toHaveBeenCalled();
  });

  it("logout waits for a pending refresh and does not emit refreshed afterward", async () => {
    const gate = deferred();
    const raw = { get: vi.fn().mockRejectedValue(expired()), post: vi.fn(path => path === "/auth/refresh" ? gate.promise : Promise.resolve({})) };
    const notify = vi.fn();
    const session = createSessionClient(raw, { notify, lock: work => Promise.resolve().then(work) });
    const pending = session.refresh().catch(() => {});
    await vi.waitFor(() => expect(raw.post).toHaveBeenCalledWith("/auth/refresh"));
    const logout = session.logout();
    gate.resolve({});
    await Promise.all([pending, logout]);
    expect(raw.post.mock.calls.map(c => c[0])).toEqual(["/auth/refresh", "/auth/logout"]);
    expect(notify).not.toHaveBeenCalledWith("auth:refreshed");
    await expect(session.refresh()).rejects.toThrow("Session ended");
  });

  it("interceptor retries once, never refreshes login errors and never loops", async () => {
    let rejected;
    const api = { interceptors: { response: { use: (_, fn) => { rejected = fn; } } }, request: vi.fn().mockResolvedValue({ data: "ok" }) };
    const session = { refresh: vi.fn().mockResolvedValue(), ended: vi.fn() };
    installSessionInterceptor(api, session);
    const config = { url: "/messages" };
    expect((await rejected({ ...expired(), config })).data).toBe("ok");
    expect(config._retried).toBe(true);
    await expect(rejected({ ...expired(), config })).rejects.toBeTruthy();
    expect(session.ended).toHaveBeenCalledTimes(1);
    await expect(rejected({ ...expired(), config: { url: "/auth/login" } })).rejects.toBeTruthy();
    expect(session.refresh).toHaveBeenCalledTimes(1);
  });
});
