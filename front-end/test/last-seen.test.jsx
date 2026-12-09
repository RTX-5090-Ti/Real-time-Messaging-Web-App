import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { formatLastSeen, nextLastSeenUpdate } from "../src/utils/chat/formatLastSeen.js";
import LastSeenStatus from "../src/components/chat/ChatWindow/LastSeenStatus.jsx";

afterEach(() => { cleanup(); vi.useRealTimers(); });
const now = new Date(2026, 11, 9, 12).getTime();
it("aligns the two-minute label to last activity even when mounted 25 seconds later", () => {
  vi.useFakeTimers(); vi.setSystemTime(now + 25000);
  render(<LastSeenStatus lastSeenAt={now} />);
  expect(screen.getByText("Hoạt động 1 phút trước")).toBeTruthy();
  act(() => vi.advanceTimersByTime(94999));
  expect(screen.getByText("Hoạt động 1 phút trước")).toBeTruthy();
  act(() => vi.advanceTimersByTime(1));
  expect(screen.getByText("Hoạt động 2 phút trước")).toBeTruthy();
});
it("schedules only the next displayed bucket and stops after the date label", () => {
  expect(nextLastSeenUpdate(now, now + 6 * 60000)).toBe(now + 10 * 60000);
  expect(nextLastSeenUpdate(now, now + 65 * 60000)).toBe(now + 120 * 60000);
  expect(nextLastSeenUpdate(now, now + 1440 * 60000)).toBeNull();
  expect(nextLastSeenUpdate("invalid", now)).toBeNull();
});
it.each([[0, 1], [1, 1], [2, 2], [4, 4], [5, 5], [6, 5], [9, 5], [10, 10], [14, 10], [15, 15], [54, 50], [59, 55]])("buckets %s minutes as %s", (minutes, bucket) => {
  expect(formatLastSeen(now - minutes * 60000, now)).toBe(`Hoạt động ${bucket} phút trước`);
});
it("formats hours and local calendar dates", () => {
  expect(formatLastSeen(now - 60 * 60000, now)).toBe("Hoạt động 1 giờ trước");
  expect(formatLastSeen(now - 1439 * 60000, now)).toBe("Hoạt động 23 giờ trước");
  expect(formatLastSeen(now - 1440 * 60000, now)).toBe("Hoạt động ngày 8/12");
  expect(formatLastSeen(new Date(2026, 11, 1).toISOString(), now)).toBe("Hoạt động ngày 1/12");
});
it("does not invent missing timestamps", () => {
  expect(formatLastSeen(null, now)).toBe("");
  expect(formatLastSeen("invalid", now)).toBe("");
});
it("updates an open header each minute and cleans up its timer", () => {
  vi.useFakeTimers(); vi.setSystemTime(now);
  const { unmount, container } = render(<LastSeenStatus lastSeenAt={now - 4 * 60000} />);
  expect(screen.getByText("Hoạt động 4 phút trước")).toBeTruthy();
  expect(container.querySelector('[aria-hidden]')).toBeNull();
  act(() => vi.advanceTimersByTime(60000));
  expect(screen.getByText("Hoạt động 5 phút trước")).toBeTruthy();
  act(() => vi.advanceTimersByTime(4 * 60000));
  expect(screen.getByText("Hoạt động 5 phút trước")).toBeTruthy();
  act(() => vi.advanceTimersByTime(60000));
  expect(screen.getByText("Hoạt động 10 phút trước")).toBeTruthy();
  unmount(); expect(vi.getTimerCount()).toBe(0);
});
