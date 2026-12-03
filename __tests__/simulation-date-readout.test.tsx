import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SimulationDateReadout } from "@/features/simulation-control/ui/simulation-date-readout";
import { MAX_SIMULATION_DATE } from "@/utils/astronomy-calculations";

describe("SimulationDateReadout", () => {
  afterEach(() => vi.useRealTimers());

  it("shows the simulated date while the clock runs", () => {
    const time = { current: new Date("2026-12-03T12:00:00Z").getTime() };
    render(<SimulationDateReadout simulationTime={time} onResetToToday={() => {}} />);
    expect(screen.getByText("Date: Dec 3, 2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back to today" })).not.toBeInTheDocument();
  });

  it("explains the stop at the end of the date range and offers a way back", () => {
    vi.useFakeTimers();
    const time = { current: new Date("2026-12-03T12:00:00Z").getTime() };
    const onResetToToday = vi.fn(() => {
      time.current = new Date("2026-12-03T12:00:00Z").getTime();
    });
    render(<SimulationDateReadout simulationTime={time} onResetToToday={onResetToToday} />);

    time.current = MAX_SIMULATION_DATE.getTime();
    act(() => vi.advanceTimersByTime(300));
    expect(screen.getByText(/end of the accurate date range/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back to today" }));
    expect(onResetToToday).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Date: Dec 3, 2026")).toBeInTheDocument();
  });
});
