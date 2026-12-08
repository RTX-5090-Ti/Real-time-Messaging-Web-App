import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import { Server } from "socket.io";
import { io as clientIO } from "socket.io-client";
import app from "../src/app.js";
import { corsOptions, isTrustedOrigin, allowedOrigins } from "../src/middlewares/csrf.js";
import { validateRuntimeConfig, trustProxyHops } from "../src/config/runtime.js";
import { getCookieOptions, setAuthCookies, clearAuthCookies } from "../src/utils/cookie.js";
import { authSocket } from "../src/sockets/authSocket.js";

const frontend = "https://real-time-messaging-web-app-nine.vercel.app";
function environment(values) {
  const previous = Object.fromEntries(Object.keys(values).map(key => [key, process.env[key]]));
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
  return () => { for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  } };
}

test("deployment configuration rejects development cookies on Render and unsafe origins", () => {
  const restore = environment({ RENDER: "true", NODE_ENV: "development", CLIENT_ORIGIN: frontend,
    JWT_SECRET: "test-only-not-a-real-secret", COOKIE_NAME: "access_token", REFRESH_COOKIE_NAME: "refresh_token",
    ACCESS_TOKEN_TTL_SECONDS: "900", TRUST_PROXY_HOPS: "1" });
  try {
    assert.throws(validateRuntimeConfig, /NODE_ENV=production/);
    process.env.NODE_ENV = "production";
    assert.doesNotThrow(validateRuntimeConfig);
    assert.equal(trustProxyHops(), 1);
    process.env.TRUST_PROXY_HOPS = "true";
    assert.throws(trustProxyHops, /TRUST_PROXY_HOPS/);
    process.env.TRUST_PROXY_HOPS = "0";
    for (const value of ["*", `${frontend}/auth`, "null"]) {
      process.env.CLIENT_ORIGIN = value;
      assert.throws(allowedOrigins);
    }
    process.env.CLIENT_ORIGIN = "";
    assert.throws(validateRuntimeConfig, /CLIENT_ORIGIN/);
    assert.equal(isTrustedOrigin("http://localhost:5173"), false);
    process.env.NODE_ENV = "development";
    assert.equal(isTrustedOrigin("http://localhost:5173"), true);
    assert.deepEqual(getCookieOptions(true), { httpOnly: true, secure: false, sameSite: "lax", path: "/auth" });
  } finally { restore(); }
});

test("production HTTP/Socket allowlists, guest behavior and cookie headers without a database", async () => {
  const restore = environment({ NODE_ENV: "production", CLIENT_ORIGIN: `${frontend}/, https://second.example`,
    COOKIE_NAME: "access_token", REFRESH_COOKIE_NAME: "refresh_token" });
  const server = http.createServer(app);
  const io = new Server(server, { cors: corsOptions });
  io.use(authSocket);
  const clients = [];
  const cookies = express();
  cookies.post("/issue", (_, res) => {
    setAuthCookies(res, { accessToken: "fake-access", refreshToken: "fake-refresh", accessMaxAge: 900000, refreshMaxAge: 604800000 });
    res.json({ ok: true });
  });
  cookies.post("/clear", (_, res) => { clearAuthCookies(res); res.json({ ok: true }); });
  const cookieServer = http.createServer(cookies);
  try {
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    await new Promise(resolve => cookieServer.listen(0, "127.0.0.1", resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const origin of [frontend, "https://second.example"]) {
      const response = await fetch(`${base}/auth/login`, { method: "OPTIONS", headers: {
        Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type",
      } });
      assert.equal(response.status, 204);
      assert.equal(response.headers.get("access-control-allow-origin"), origin);
      assert.equal(response.headers.get("access-control-allow-credentials"), "true");
    }
    for (const origin of ["https://evil.example", "null", `${frontend}.evil.example`]) {
      const response = await fetch(`${base}/auth/login`, { method: "POST", headers: { Origin: origin } });
      assert.equal(response.status, 403);
      assert.equal(response.headers.get("access-control-allow-origin"), null);
    }
    const guest = await fetch(`${base}/auth/me`, { headers: { Origin: frontend } });
    assert.equal(guest.status, 401);
    assert.equal((await guest.json()).code, "NO_SESSION");
    assert.equal(guest.headers.get("cache-control"), "no-store");
    const expired = await fetch(`${base}/auth/me`, { headers: { Origin: frontend, Cookie: "refresh_token=fake" } });
    assert.equal((await expired.json()).code, "NO_ACCESS_TOKEN");
    for (const [origin, code] of [[frontend, "NO_ACCESS_TOKEN"], ["https://evil.example", "UNTRUSTED_ORIGIN"]]) {
      const client = clientIO(base, { transports: ["websocket"], extraHeaders: { Origin: origin }, reconnection: false, autoConnect: false });
      clients.push(client);
      const error = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("Socket auth test timed out")), 3000);
        client.once("connect_error", error => { clearTimeout(timer); resolve(error); });
        client.connect();
      });
      assert.equal(error.data.code, code);
    }
    for (const path of ["issue", "clear"]) {
      const response = await fetch(`http://127.0.0.1:${cookieServer.address().port}/${path}`, { method: "POST" });
      const headers = response.headers.getSetCookie();
      assert.equal(headers.length, 2);
      for (const header of headers) {
        assert.match(header, /HttpOnly/); assert.match(header, /Secure/); assert.match(header, /SameSite=None/);
        assert.doesNotMatch(header, /Domain=/);
      }
      assert.match(headers[0], /Path=\/(?:;|$)/);
      assert.match(headers[1], /Path=\/auth(?:;|$)/);
      if (path === "issue") { assert.match(headers[0], /Max-Age=900;/); assert.match(headers[1], /Max-Age=604800;/); }
      else for (const header of headers) assert.match(header, /Expires=Thu, 01 Jan 1970/);
    }
  } finally {
    clients.forEach(client => client.disconnect());
    await new Promise(resolve => io.close(resolve));
    await new Promise(resolve => cookieServer.close(resolve));
    restore();
  }
});
