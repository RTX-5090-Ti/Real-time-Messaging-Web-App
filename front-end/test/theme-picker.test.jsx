import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import ThemePicker from "../src/components/chat/ThemePicker.jsx";

afterEach(cleanup);

function openPicker() {
  const onSelect = vi.fn();
  render(<><div role="tabpanel" tabIndex={0}><ThemePicker onSelect={onSelect} /></div><button>Outside</button></>);
  const trigger = screen.getByRole("button", { name: "Choose theme: Cosmic" });
  fireEvent.click(trigger);
  return { onSelect, trigger };
}

it("selects another theme after Safari blurs the selected button without a focus target", () => {
  const { onSelect, trigger } = openPicker();
  const cosmic = screen.getByRole("button", { name: "Cosmic", exact: true });
  const winter = screen.getByRole("button", { name: "Winter", exact: true });
  fireEvent.pointerDown(winter);
  // Cancel WebKit's default mouse focus transfer to the surrounding tabpanel.
  expect(fireEvent.mouseDown(winter)).toBe(false);
  fireEvent.blur(cosmic, { relatedTarget: null });
  expect(screen.queryByRole("group", { name: "Theme choices" })).not.toBeNull();
  fireEvent.click(winter);
  expect(onSelect).toHaveBeenCalledExactlyOnceWith("winter");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);
});

it("keeps the picker open for internal focus and closes when keyboard focus leaves", () => {
  const { onSelect, trigger } = openPicker();
  act(() => screen.getByRole("button", { name: "Winter", exact: true }).focus());
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  act(() => screen.getByRole("button", { name: "Outside" }).focus());
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(onSelect).not.toHaveBeenCalled();
});

it("dismisses on an outside pointer press", () => {
  const { trigger } = openPicker();
  fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
});

it("dismisses with Escape and returns focus to the trigger", () => {
  const { trigger } = openPicker();
  fireEvent.keyDown(document.activeElement, { key: "Escape" });
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);
});
