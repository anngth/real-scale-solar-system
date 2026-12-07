import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { ModalOverlay } from "@/features/planet-modal/ui/modal-overlay";
import { planetData } from "@/data/planet-data";

vi.mock("@/features/planet-modal/ui/planet-info", () => ({
  PlanetInfo: () => <div>planet info</div>,
}));

const earth = planetData.find((planet) => planet.name === "Earth")!;

describe("ModalOverlay", () => {
  afterEach(cleanup);

  it("is a labelled modal dialog", () => {
    render(<ModalOverlay planet={earth} onClose={vi.fn()} onFocusPlanet={vi.fn()} />);
    const dialog = screen.getByRole("dialog", { name: "Earth information" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
  });

  it("closes on Escape and marks the key as handled", () => {
    const onClose = vi.fn();
    render(<ModalOverlay planet={earth} onClose={onClose} onFocusPlanet={vi.fn()} />);
    const event = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    window.dispatchEvent(event);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it("ignores Escape another control already handled, and other keys", () => {
    const onClose = vi.fn();
    render(<ModalOverlay planet={earth} onClose={onClose} onFocusPlanet={vi.fn()} />);
    const handled = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    handled.preventDefault();
    window.dispatchEvent(handled);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("stops listening once closed", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <ModalOverlay planet={earth} onClose={onClose} onFocusPlanet={vi.fn()} />,
    );
    rerender(<ModalOverlay planet={null} onClose={onClose} onFocusPlanet={vi.fn()} />);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });
});
