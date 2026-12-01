import { useRef, useState } from "react";
import { AuthAPI } from "../../api/auth.api.js";

import DeviceSessions from "./DeviceSessions.jsx";

export default function SecuritySettings() {
  const [deviceVersion, setDeviceVersion] = useState(0);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    setError("");
    setSuccess("");
    if (!passwords.currentPassword) return setError("Nhập mật khẩu hiện tại.");
    if ([...passwords.newPassword].length < 8) return setError("Mật khẩu mới cần ít nhất 8 ký tự.");
    if (new TextEncoder().encode(passwords.newPassword).length > 72) return setError("Mật khẩu mới quá dài (tối đa 72 byte UTF-8).");
    if (passwords.newPassword === passwords.currentPassword) return setError("Mật khẩu mới phải khác mật khẩu hiện tại.");
    if (passwords.confirmPassword !== passwords.newPassword) return setError("Xác nhận mật khẩu mới không khớp.");
    submitting.current = true;
    setBusy(true);
    try {
      await AuthAPI.changePassword(passwords);
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setShowPassword(false);
      setSuccess("Đổi mật khẩu thành công. Các phiên đăng nhập khác đã được đăng xuất.");
      setDeviceVersion(value => value + 1);
    } catch (err) {
      const data = err.response?.data;
      setError(err.response?.status === 429 ? "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau."
        : err.response?.status === 400 ? Object.values(data?.errors || {})[0] || data?.message || "Kiểm tra lại mật khẩu."
        : "Không thể đổi mật khẩu. Kiểm tra kết nối và thử lại.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  const fieldClass = "mt-2 h-11 w-full min-w-0 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 dark:border-zinc-700 dark:bg-zinc-950/40 dark:text-zinc-100";

  return (
    <div className="space-y-6">
      <DeviceSessions key={deviceVersion} />

      <section className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700 sm:p-5" aria-labelledby="password-heading">
        <h4 id="password-heading" className="font-semibold">Đổi mật khẩu</h4>
        <form className="mt-4 space-y-4" onSubmit={submit} aria-busy={busy}>
          {[
            { name: "currentPassword", label: "Mật khẩu hiện tại", autoComplete: "current-password" },
            { name: "newPassword", label: "Mật khẩu mới", autoComplete: "new-password" },
            { name: "confirmPassword", label: "Xác nhận mật khẩu mới", autoComplete: "new-password" },
          ].map(field => <label key={field.name} className="block text-sm font-medium text-zinc-600 dark:text-zinc-300">
            {field.label}
            <input name={field.name} type={showPassword ? "text" : "password"} autoComplete={field.autoComplete} placeholder={field.label} className={fieldClass}
              required disabled={busy} maxLength={field.name === "currentPassword" ? 1024 : 72}
              value={passwords[field.name]} onChange={event => { setPasswords(value => ({ ...value, [field.name]: event.target.value })); setError(""); setSuccess(""); }} />
          </label>)}
          <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <input type="checkbox" checked={showPassword} onChange={event => setShowPassword(event.target.checked)} className="size-4 accent-violet-600" />Hiện mật khẩu
          </label>
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          {success && <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">{success}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Ít nhất 8 ký tự. Đổi mật khẩu sẽ đăng xuất các phiên khác.</p>
            <button type="submit" disabled={busy} className="cursor-pointer rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 focus-visible:ring-4 focus-visible:ring-violet-500/25 disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Đang cập nhật…" : "Cập nhật mật khẩu"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
