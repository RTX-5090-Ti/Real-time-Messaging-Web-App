export function nextLastSeenUpdate(value, now = Date.now()) {
  if (!value) return null;
  const at = new Date(value).getTime();
  if (!Number.isFinite(at)) return null;
  const minutes = Math.max(0, Math.floor((now - at) / 60000));
  if (minutes >= 1440) return null;
  const nextMinute = minutes < 5 ? Math.max(2, minutes + 1)
    : minutes < 60 ? (Math.floor(minutes / 5) + 1) * 5
      : (Math.floor(minutes / 60) + 1) * 60;
  return at + nextMinute * 60000;
}

export function formatLastSeen(value, now = Date.now()) {
  if (!value) return "";
  const at = new Date(value);
  if (!Number.isFinite(at.getTime())) return "";
  const minutes = Math.max(1, Math.floor((now - at.getTime()) / 60000));
  if (minutes >= 1440) return `Hoạt động ngày ${at.getDate()}/${at.getMonth() + 1}`;
  if (minutes >= 60) return `Hoạt động ${Math.floor(minutes / 60)} giờ trước`;
  const bucket = minutes <= 5 ? minutes : Math.floor(minutes / 5) * 5;
  return `Hoạt động ${bucket} phút trước`;
}
