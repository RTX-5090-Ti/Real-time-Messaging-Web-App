import { useState } from "react";
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import AppearanceStudio from "../src/components/chat/AppearanceStudio.jsx";

afterEach(cleanup);
it.each(["Mint", "Rose", "Sunset", "Slate"])("previews, cancels and applies %s", name => {
  render(<Harness />);
  fireEvent.click(screen.getByRole("button", { name: `Chọn ${name}` }));
  expect(screen.getByTestId("color").textContent).toBe(name.toLowerCase());
  fireEvent.click(screen.getByText("Toggle settings"));
  expect(screen.getByTestId("color").textContent).toBe("violet");
  fireEvent.click(screen.getByText("Toggle settings"));
  fireEvent.click(screen.getByRole("button", { name: `Chọn ${name}` }));
  fireEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
  fireEvent.click(screen.getByText("Toggle settings"));
  fireEvent.click(screen.getByText("Toggle settings"));
  expect(screen.getByRole("button", { name: `Chọn ${name}, Hiện tại` })).toBeTruthy();
});
function Harness() {
  const [applied, setApplied] = useState("violet");
  const [preview, setPreview] = useState(null);
  const [open, setOpen] = useState(true);
  return <><output data-testid="color">{preview || applied}</output>
    <button onClick={() => setOpen(value => !value)}>Toggle settings</button>
    {open && <AppearanceStudio currentPreset={applied} onPreviewPreset={setPreview} onApplyPreset={setApplied} />}</>;
}
it("previews Ocean immediately and cancels unapplied changes on close", () => {
  render(<Harness />);
  fireEvent.click(screen.getByRole("button", { name: "Chọn Ocean" }));
  expect(screen.getByTestId("color").textContent).toBe("ocean");
  expect(screen.getByRole("button", { name: "Chọn Violet, Hiện tại" })).toBeTruthy();
  fireEvent.click(screen.getByText("Toggle settings"));
  expect(screen.getByTestId("color").textContent).toBe("violet");
});
it("retains an applied choice across Settings openings but resets on a fresh mount", () => {
  const view = render(<Harness />);
  fireEvent.click(screen.getByRole("button", { name: "Chọn Ocean" }));
  fireEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
  fireEvent.click(screen.getByText("Toggle settings"));
  expect(screen.getByTestId("color").textContent).toBe("ocean");
  fireEvent.click(screen.getByText("Toggle settings"));
  expect(screen.getByRole("button", { name: "Chọn Ocean, Hiện tại" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Chọn Mint" }).disabled).toBe(false);
  view.unmount();
  render(<Harness />);
  expect(screen.getByTestId("color").textContent).toBe("violet");
});
