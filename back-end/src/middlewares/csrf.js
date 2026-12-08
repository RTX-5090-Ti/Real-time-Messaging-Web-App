export function allowedOrigins() {
  const configured = process.env.CLIENT_ORIGIN || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173");
  return configured.split(",").map(value => value.trim()).filter(Boolean).map(value => {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
        url.pathname !== "/" || url.search || url.hash)
      throw new Error("CLIENT_ORIGIN must contain HTTP(S) origins only");
    return url.origin;
  });
}
export function isTrustedOrigin(origin) {
  return typeof origin === "string" && allowedOrigins().includes(origin);
}
// Share the exact allowlist between HTTP CORS, Socket.IO CORS and CSRF.
export const corsOptions = {
  origin(origin, callback) { callback(null, isTrustedOrigin(origin)); },
  credentials: true,
};
// Auth mutations always require Origin; browsers set it and JS cannot forge it.
export function requireTrustedOrigin(req, res, next) {
  if (!isTrustedOrigin(req.get("origin"))) return res.status(403).json({ code: "UNTRUSTED_ORIGIN", message: "Untrusted origin" });
  next();
}
