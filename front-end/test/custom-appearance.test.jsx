import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import CustomAppearanceEditor from "../src/components/chat/CustomAppearanceEditor.jsx";
import AppearanceStudio from "../src/components/chat/AppearanceStudio.jsx";
import { DEFAULT_CUSTOM_THEME, createCustomPreview } from "../src/appearance/customPreview.js";

afterEach(cleanup);
const slider = name => screen.getByRole("slider", { name });
const preview = () => screen.getByRole("figure", { name: "Live Preview" });
it("updates all preview parameters, preserves values across modes and resets locally", () => {
  render(<CustomAppearanceEditor />);
  expect(slider("Color Style").value).toBe("265");
  expect(slider("Background Opacity").value).toBe("85");
  fireEvent.change(slider("Color Style"), { target: { value: "130" } });
  fireEvent.change(slider("Background Opacity"), { target: { value: "20" } });
  expect(preview().style.getPropertyValue("--preview-sidebar-bg")).toContain("/ 0.2");
  expect(preview().style.getPropertyValue("--preview-border-radius")).toBe("16px");
  const light = preview().style.getPropertyValue("--preview-text-primary");
  fireEvent.click(screen.getByRole("button", { name: "Dark Mode" }));
  expect(slider("Color Style").value).toBe("130");
  expect(slider("Background Opacity").value).toBe("20");
  expect(preview().style.getPropertyValue("--preview-text-primary")).not.toBe(light);
  expect(preview().style.opacity).toBe("");
  fireEvent.click(screen.getByRole("button", { name: "Reset customization" }));
  expect(slider("Color Style").value).toBe("265");
  expect(slider("Background Opacity").value).toBe("85");
  expect(screen.getByRole("button", { name: "Light Mode" }).getAttribute("aria-pressed")).toBe("true");
});
it("keeps tabs visible and preserves local Custom edits across tab switches", () => {
  const showPreview = vi.fn(), apply = vi.fn();
  render(<AppearanceStudio currentPreset="mint" onPreviewPreset={showPreview} onApplyPreset={apply} />);
  fireEvent.click(screen.getByRole("tab", { name: "Custom" }));
  expect(screen.queryByRole("heading", { name: "Custom Theme Editor" })).toBeNull();
  expect(screen.getByRole("slider", { name: "Color Style" })).toBeTruthy();
  expect(screen.getByRole("tablist")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
  showPreview.mockClear();
  fireEvent.change(slider("Color Style"), { target: { value: "359" } });
  fireEvent.click(screen.getByRole("button", { name: "Dark Mode" }));
  expect(showPreview).not.toHaveBeenCalled();
  expect(apply).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Áp dụng" })).toBeTruthy();
  fireEvent.click(screen.getByRole("tab", { name: "Presets" }));
  expect(screen.getByRole("heading", { name: "Appearance Studio" })).toBeTruthy();
  fireEvent.click(screen.getByRole("tab", { name: "Themes" }));
  fireEvent.click(screen.getByRole("tab", { name: "Custom" }));
  expect(slider("Color Style").value).toBe("359");
  expect(screen.getByRole("button", { name: "Dark Mode" }).getAttribute("aria-pressed")).toBe("true");
});
it("retains the draft after a failed save and prevents duplicate submissions", async () => {
  let reject;
  const onApply = vi.fn().mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; })).mockResolvedValueOnce(undefined);
  render(<CustomAppearanceEditor onApply={onApply} />);
  fireEvent.change(slider("Color Style"), { target: { value: "180" } });
  fireEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
  fireEvent.click(screen.getByRole("button", { name: "Đang lưu…" }));
  expect(onApply).toHaveBeenCalledTimes(1);
  await act(async () => reject(new Error("offline")));
  expect(screen.getByRole("alert")).toBeTruthy();
  expect(slider("Color Style").value).toBe("180");
  fireEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
  await screen.findByText("Đã lưu giao diện.");
  expect(onApply).toHaveBeenLastCalledWith({ type: "custom", hue: 180, opacity: 85, mode: "light" });
});
it("uses background alpha only and clamps parameters to supported bounds", () => {
  for (const mode of ["light", "dark"]) {
    for (const hue of [0, 60, 120, 180, 265, 359]) {
      const low = createCustomPreview({ ...DEFAULT_CUSTOM_THEME, mode, hue, opacity: 20 });
      const full = createCustomPreview({ ...DEFAULT_CUSTOM_THEME, mode, hue, opacity: 100 });
      expect(low["--preview-sidebar-bg"]).toContain("/ 0.2");
      expect(full["--preview-sidebar-bg"]).toContain("/ 1)");
      expect(low["--preview-text-primary"]).toBe(full["--preview-text-primary"]);
      expect(low["--preview-sent-message-bg"]).toBe(full["--preview-sent-message-bg"]);
      expect(low["--preview-backdrop-blur"]).toBe("10px");
    }
  }
  expect(createCustomPreview({ hue: 999, opacity: -1, borderRadius: 99 })["--preview-border-radius"]).toBe("30px");
});
