import { allowedOrigins } from "../middlewares/csrf.js";
import { accessCookieName, refreshCookieName } from "../utils/cookie.js";
import { accessTokenSeconds } from "../utils/jwt.js";

export function trustProxyHops() {
  const hops = Number(process.env.TRUST_PROXY_HOPS || 0);
  if (!Number.isInteger(hops) || hops < 0 || hops > 5)
    throw new Error("TRUST_PROXY_HOPS must be an integer between 0 and 5");
  return hops;
}

export function validateRuntimeConfig() {
  if (process.env.RENDER === "true" && process.env.NODE_ENV !== "production")
    throw new Error("Render requires NODE_ENV=production so auth cookies use Secure and SameSite=None");
  const origins = allowedOrigins();
  if (process.env.NODE_ENV === "production") {
    if (!origins.length || origins.some(origin => !origin.startsWith("https://")))
      throw new Error("Production CLIENT_ORIGIN must explicitly list trusted HTTPS frontend origins");
    if (!process.env.JWT_SECRET?.trim()) throw new Error("JWT_SECRET is required in production");
  }
  if (accessCookieName() === refreshCookieName())
    throw new Error("COOKIE_NAME and REFRESH_COOKIE_NAME must be different");
  accessTokenSeconds();
  trustProxyHops();
}
