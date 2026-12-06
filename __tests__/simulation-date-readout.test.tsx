import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SimulationDateReadout } from "@/features/simulation-control/ui/simulation-date-readout";
import { MAX_SIMULATION_DATE, MIN_SIMULATION_DATE } from "@/utils/astronomy-calculations";

const TODAY = new Date("2026-12-03T12:00:00Z").getTime();

function renderReadout(time: { current: number }, options: { isPaused?: boolean; isReversed?: boolean; onResetToToday?: () => void } = {}) {
  return render(
    <SimulationDateReadout
      simulationTime={time}
      isPaused={options.isPaused ?? false}
      isReversed={options.isReversed ?? false}
      onResetToToday={options.onResetToToday ?? (() => {})}
    />,
  );
}

describe("SimulationDateReadout", () => {
  afterEach(() => vi.useRealTimers());

  it("shows the simulated date while the clock runs", () => {
    renderReadout({ current: TODAY });
    expect(screen.getByText("Date: Dec 3, 2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back to today" })).not.toBeInTheDocument();
  });

  it("says when the clock is paused or running backwards", () => {
    const { rerender } = renderReadout({ current: TODAY }, { isPaused: true });
    expect(screen.getByText("Date: Dec 3, 2026 · Paused")).toBeInTheDocument();
    rerender(
      <SimulationDateReadout simulationTime={{ current: TODAY }} isPaused={false} isReversed onResetToToday={() => {}} />,
    );
    expect(screen.getByText("Date: Dec 3, 2026 · Reverse")).toBeInTheDocument();
  });

  it("explains the stop at the end of the date range and offers a way back", () => {
    vi.useFakeTimers();
    const time = { current: TODAY };
    const onResetToToday = vi.fn(() => {
      time.current = TODAY;
    });
    renderReadout(time, { onResetToToday });

    time.current = MAX_SIMULATION_DATE.getTime();
    act(() => vi.advanceTimersByTime(300));
    expect(screen.getByText(/end of the accurate date range/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back to today" }));
    expect(onResetToToday).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Date: Dec 3, 2026")).toBeInTheDocument();
  });

  it("explains the stop at the start of the range when running backwards", () => {
    renderReadout({ current: MIN_SIMULATION_DATE.getTime() }, { isReversed: true });
    expect(screen.getByText(/start of the accurate date range/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to today" })).toBeInTheDocument();
  });

  it("is not stuck at the end of the range once time runs backwards", () => {
    renderReadout({ current: MAX_SIMULATION_DATE.getTime() }, { isReversed: true });
    expect(screen.queryByRole("button", { name: "Back to today" })).not.toBeInTheDocument();
    expect(screen.getByText(/· Reverse/)).toBeInTheDocument();
  });
});
