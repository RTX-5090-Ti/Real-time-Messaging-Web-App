import { assertSessionActive, authError } from "../services/session.service.js";
import { authSocket } from "./authSocket.js";
import { createTypingTracker } from "./typing.js";
import { registerConversationHandlers } from "./conversation.handlers.js";
import { registerMessageHandlers } from "./message.handlers.js";
import { fail } from "../validations/chatPayload.js";
import { limitTyping, limitSocket } from "../middlewares/rateLimit.js";

import User from "../models/User.js";
import { createPresenceTracker } from "./presence.js";

export function initSocket(io, { presenceGraceMs = 60000 } = {}) {
  const presence = createPresenceTracker({
    graceMs: presenceGraceMs,
    emit: payload => io.emit("presence:update", payload),
    persist: (id, at) => User.updateOne({ _id: id }, { $max: { lastSeenAt: at } }, { timestamps: false }),
  });
  io.presenceTracker = presence;
  io.httpServer?.once("close", () => presence.dispose());
  io.use(authSocket);
  const typing = createTypingTracker(io);
  io.typingTracker = typing;

  io.on("connection", (socket) => {
    const userId = socket.user.id;
    socket.join(`session:${socket.auth.sessionId}`);
    assertSessionActive(socket.auth.sessionId, userId).catch(() => {
      socket.emit("auth:revoked", { code: "SESSION_REVOKED" });
      socket.disconnect(true);
    });
    const expire = () => {
      socket.emit("auth:expired", { code: "ACCESS_EXPIRED" });
      socket.disconnect(true);
    };
    const expiryTimer = setTimeout(expire, Math.max(0, socket.auth.expiresAt - Date.now()));
    expiryTimer.unref?.();
    const on = (event, handler) => socket.on(event, async (payload, callback) => {
      let replied = false;
      const ack = (result) => {
        if (replied) return;
        replied = true;
        if (typeof callback === "function") callback(result);
      };
      try {
        limitSocket(String(userId));
        if (event.startsWith("typing:")) limitTyping(String(userId));
        if (!["presence:sync", "conversation:join", "conversation:leave", "conversation:read"].includes(event) &&
            (!payload || typeof payload !== "object" || Array.isArray(payload))) fail("INVALID_PAYLOAD");
        if (socket.auth.expiresAt <= Date.now()) throw authError("ACCESS_EXPIRED");
        await assertSessionActive(socket.auth.sessionId, userId);
        await handler(payload, ack);
        ack({ ok: true });
      } catch (err) {
        if (!err.status) console.error(event, err);
        const error = err.status ? err.message : "SERVER_ERROR";
        ack({ ok: false, error, retryAfter: err.retryAfter });
        if (err.status === 401) {
          if (err.code === "ACCESS_EXPIRED") expire();
          else { socket.emit("auth:revoked", { code: err.code }); socket.disconnect(true); }
        }
        if (typeof callback !== "function") socket.emit("operation:error", { event, error });
      }
    });
    // Join user room for direct notifications (read receipts, presence, etc.)
    socket.join(`user:${socket.user.id}`);
    // socket.join(`user:${userId}`);
    console.log("🟢 Socket connected:", socket.user.name);

    // Trạng thái: dánh dấu là online
    presence.connect(userId, socket.id);
    const onHeartbeat = packet => { if (packet.type === "pong") presence.touch(userId); };
    socket.conn.on("packet", onHeartbeat);
    // Gửi trạng thái đến socket này
    socket.emit("presence:state", { onlineUserIds: presence.onlineIds() });
    // Thông báo người này đanh online


    on("presence:sync", () => {
      socket.emit("presence:state", { onlineUserIds: presence.onlineIds() });
    });

    // join vào 1 conversation
    registerConversationHandlers(io, socket, on, typing);
    registerMessageHandlers(socket, on, typing);

    socket.on("disconnect", reason => {
      clearTimeout(expiryTimer);
      typing.disconnect(socket);
      socket.conn.off("packet", onHeartbeat);
      presence.disconnect(userId, socket.id, reason);
      console.log("🔴 Socket disconnected:", socket.user.name);
    });
  });
}
