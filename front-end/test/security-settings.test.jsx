import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import SecuritySettings from "../src/components/chat/SecuritySettings.jsx";
const api = vi.hoisted(() => ({ changePassword: vi.fn(), sessions: vi.fn() }));
vi.mock("../src/api/auth.api.js", () => ({ AuthAPI: api }));
vi.mock("../src/socket/socket.js", () => ({ socket: { on: vi.fn(), off: vi.fn() } }));
beforeEach(() => {
  api.changePassword.mockReset();
  api.sessions.mockReset().mockResolvedValue({ data: { sessions: [] } });
});
afterEach(cleanup);
function fill(confirm = "new-password-456") {
  fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại"), { target: { value: "old-password-123" } });
  fireEvent.change(screen.getByLabelText("Mật khẩu mới"), { target: { value: "new-password-456" } });
  fireEvent.change(screen.getByLabelText("Xác nhận mật khẩu mới"), { target: { value: confirm } });
}
function submit() { fireEvent.submit(screen.getByLabelText("Mật khẩu hiện tại").closest("form")); }
it("blocks mismatched confirmation without sending passwords", async () => {
  render(<SecuritySettings />);
  fill("wrong"); submit();
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Xác nhận mật khẩu mới không khớp.");
  expect(api.changePassword).not.toHaveBeenCalled();
});
it("shows current-password errors without ending the session and permits retry", async () => {
  api.changePassword.mockRejectedValue({ response: { status: 400, data: { message: "Mật khẩu hiện tại không đúng." } } });
  render(<SecuritySettings />);
  fill(); submit();
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Mật khẩu hiện tại không đúng.");
  expect(screen.getByRole("button", { name: "Cập nhật mật khẩu" }).disabled).toBe(false);
});
it("prevents duplicate submissions, clears passwords and reloads devices after success", async () => {
  let resolve;
  api.changePassword.mockReturnValue(new Promise(done => { resolve = done; }));
  render(<SecuritySettings />);
  fill(); submit(); submit();
  expect(api.changePassword).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText("Mật khẩu hiện tại").disabled).toBe(true);
  resolve({ data: { ok: true } });
  await screen.findByText("Đổi mật khẩu thành công. Các phiên đăng nhập khác đã được đăng xuất.");
  expect(screen.getByLabelText("Mật khẩu hiện tại").value).toBe("");
  expect(screen.getByLabelText("Mật khẩu mới").value).toBe("");
  expect(screen.getByLabelText("Xác nhận mật khẩu mới").value).toBe("");
  await waitFor(() => expect(api.sessions).toHaveBeenCalledTimes(2));
});
