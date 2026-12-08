import { requireTrustedOrigin } from "../middlewares/csrf.js";
import { httpLimit, limitAuth, limitRefresh, limitPassword } from "../middlewares/rateLimit.js";
import { Router } from "express";
import { register, login, logout, refresh, listSessions, revokeManagedSession, revokeOtherSessions, changePassword } from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { validate } from "../middlewares/validate.js";
import { registerRules, loginRules, changePasswordRules } from "../validations/auth.validation.js";
import { accessCookieName, refreshCookieName } from "../utils/cookie.js";

const router = Router();
router.use((req, res, next) => { res.set("Cache-Control", "no-store"); next(); });

router.post("/register", requireTrustedOrigin, httpLimit(limitAuth), registerRules, validate, register);
router.post("/login", requireTrustedOrigin, httpLimit(limitAuth), loginRules, validate, login);
router.post("/logout", requireTrustedOrigin, logout);
router.post("/refresh", requireTrustedOrigin, httpLimit(limitRefresh), refresh);
router.get("/me", (req, res, next) => {
  // The refresh cookie has Path=/auth: inspect it here, never on /messages etc.
  if (!req.cookies?.[accessCookieName()] && !req.cookies?.[refreshCookieName()])
    return res.status(401).json({ code: "NO_SESSION", message: "No authentication cookies" });
  next();
}, requireAuth, (req, res) => res.json({ user: req.user }));
router.get("/sessions", requireAuth, listSessions);
router.post("/change-password", requireTrustedOrigin, requireAuth, httpLimit(limitPassword), changePasswordRules, validate, changePassword);
router.post("/sessions/revoke-others", requireTrustedOrigin, requireAuth, revokeOtherSessions);
router.delete("/sessions/:id", requireTrustedOrigin, requireAuth, revokeManagedSession);

export default router;
