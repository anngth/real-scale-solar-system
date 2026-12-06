"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link, Pause, Play, Rewind } from "lucide-react";
import { cn } from "@/shared/ui/cn";

const iconButton =
  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-white transition-colors hover:bg-gray-700";

type ClockButtonsProps = {
  isPaused: boolean;
  isReversed: boolean;
  onTogglePause: () => void;
  onToggleReverse: () => void;
};

/** Play/pause and direction for the Speed Mode clock. */
export function ClockButtons({ isPaused, isReversed, onTogglePause, onToggleReverse }: ClockButtonsProps) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        onClick={onToggleReverse}
        aria-pressed={isReversed}
        aria-label="Run time backwards"
        title="Run time backwards"
        className={cn(iconButton, isReversed && "bg-blue-600 hover:bg-blue-500")}
      >
        <Rewind size={14} />
      </button>
      <button
        type="button"
        onClick={onTogglePause}
        aria-label={isPaused ? "Resume" : "Pause"}
        title={isPaused ? "Resume (Space)" : "Pause (Space)"}
        className={iconButton}
      >
        {isPaused ? <Play size={14} /> : <Pause size={14} />}
      </button>
    </div>
  );
}

const COPIED_MS = 2000;

type ShareLinkButtonProps = {
  getShareUrl: () => string;
};

/** Copies a link that reopens the current view. */
export function ShareLinkButton({ getShareUrl }: ShareLinkButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const copy = async () => {
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setStatus("idle"), COPIED_MS);
  };

  const label = status === "copied" ? "Link copied" : status === "failed" ? "Copy failed" : "Copy link";

  return (
    <button
      type="button"
      onClick={copy}
      title="Copy a link to this date, view and speed"
      className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-gray-300 transition-colors hover:bg-gray-700 hover:text-white"
    >
      {status === "copied" ? <Check size={12} /> : <Link size={12} />}
      <span aria-live="polite">{label}</span>
    </button>
  );
}
