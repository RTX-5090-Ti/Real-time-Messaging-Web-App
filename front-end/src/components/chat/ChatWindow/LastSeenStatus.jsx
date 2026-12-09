import { useEffect, useState } from "react";
import { formatLastSeen, nextLastSeenUpdate } from "../../../utils/chat/formatLastSeen.js";

export default function LastSeenStatus({ lastSeenAt }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!lastSeenAt) return;
    let timer;
    const update = () => {
      clearTimeout(timer);
      const current = Date.now();
      setNow(current);
      const next = nextLastSeenUpdate(lastSeenAt, current);
      if (next !== null) timer = setTimeout(update, Math.max(1, next - current));
    };
    // Align to last activity, not the time this header mounted after the grace period.
    timer = setTimeout(update, 0);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [lastSeenAt]);
  const label = formatLastSeen(lastSeenAt, now);
  return label ? <span className="text-[11px] md:text-xs leading-4 font-medium text-zinc-500">{label}</span> : null;
}
