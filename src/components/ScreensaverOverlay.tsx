import React, { useEffect, useState } from 'react';
import { Lock, Minimize2, Sun } from 'lucide-react';
import { formatTimeDisplay } from '../data/defaultSchedules';
import { ScreensaverSettings, TimerStatus } from '../types/schedule';

interface ScreensaverOverlayProps {
  isOpen: boolean;
  now: Date;
  status: TimerStatus;
  settings: ScreensaverSettings;
  wakeLockActive: boolean;
  lockWidgetActive: boolean;
  onToggleLockWidget: () => void;
  onCycleDim: () => void;
  onExit: () => void;
}

export const ScreensaverOverlay: React.FC<ScreensaverOverlayProps> = ({
  isOpen,
  now,
  status,
  settings,
  wakeLockActive,
  lockWidgetActive,
  onToggleLockWidget,
  onCycleDim,
  onExit,
}) => {
  const [controlsVisible, setControlsVisible] = useState(true);
  const [shiftOffset, setShiftOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!isOpen) return;

    let timer: number | undefined;
    const bumpActivity = () => {
      setControlsVisible(true);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setControlsVisible(false);
      }, 4000);
    };

    bumpActivity();
    window.addEventListener('mousemove', bumpActivity);
    window.addEventListener('touchstart', bumpActivity, { passive: true });
    window.addEventListener('keydown', bumpActivity);

    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('mousemove', bumpActivity);
      window.removeEventListener('touchstart', bumpActivity);
      window.removeEventListener('keydown', bumpActivity);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !settings.burnInShift) {
      setShiftOffset({ x: 0, y: 0 });
      return;
    }

    const updateShift = () => {
      const minute = new Date().getMinutes();
      const angle = (minute % 12) * ((Math.PI * 2) / 12);
      setShiftOffset({
        x: Math.round(Math.cos(angle) * 10),
        y: Math.round(Math.sin(angle) * 8),
      });
    };

    updateShift();
    const id = window.setInterval(updateShift, 60000);
    return () => window.clearInterval(id);
  }, [isOpen, settings.burnInShift]);

  if (!isOpen) return null;

  const formattedClock = now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    second: settings.showSeconds ? '2-digit' : undefined,
    hour12: !settings.use24HourClock,
  });

  const formattedDate = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black px-6 py-8 text-zinc-100 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Lock screen timer screensaver"
    >
      {/* Top Clock & Date */}
      <div
        className="flex flex-col items-center gap-1 pt-safe text-center transition-opacity duration-500"
        style={{
          opacity: settings.dimPercent / 100,
          transform: `translate3d(${shiftOffset.x}px, ${shiftOffset.y}px, 0)`,
        }}
      >
        <div className="font-mono text-xl font-medium tracking-tight text-zinc-400 tabular-nums sm:text-2xl">
          {formattedClock}
        </div>
        <div className="text-xs font-medium text-zinc-600 sm:text-sm">
          {formattedDate}
          {wakeLockActive ? ' · Screen kept awake' : ''}
        </div>
      </div>

      {/* Central Lock-Screen Countdown */}
      <div
        className="flex w-full max-w-4xl flex-col items-center text-center transition-transform duration-1000 ease-out"
        style={{
          opacity: settings.dimPercent / 100,
          transform: `translate3d(${shiftOffset.x}px, ${shiftOffset.y}px, 0)`,
        }}
      >
        <div
          className="text-sm font-semibold tracking-widest uppercase sm:text-base"
          style={{ color: status.color }}
        >
          {status.badge}
        </div>

        <h2 className="mt-2 max-w-2xl text-balance text-2xl font-semibold tracking-tight text-zinc-200 sm:text-4xl lg:text-5xl">
          {status.title}
        </h2>

        <div
          className="my-4 font-mono text-[clamp(4.5rem,20vw,13rem)] leading-none font-bold tracking-tighter tabular-nums sm:my-6"
          style={{ color: status.color }}
        >
          {status.timeStr}
        </div>

        {/* Hairline Progress Bar */}
        {status.phase !== 'off_duty' && (
          <div className="w-full max-w-md space-y-2.5">
            <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-900">
              <div
                className="h-full transition-all duration-700 ease-out"
                style={{
                  width: `${status.progressPercent}%`,
                  backgroundColor: status.color,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500 tabular-nums sm:text-sm">
              <span>{status.range}</span>
              <span>{Math.round(status.progressPercent)}% elapsed</span>
            </div>
          </div>
        )}

        {status.phase === 'off_duty' && (
          <p className="text-sm text-zinc-500 sm:text-base">{status.range}</p>
        )}

        {status.nextPeriod && status.phase !== 'passing' && (
          <p className="mt-5 text-sm text-zinc-500">
            Up next: <span className="text-zinc-300">{status.nextPeriod.name}</span> at{' '}
            <span className="font-mono tabular-nums text-zinc-300">
              {formatTimeDisplay(status.nextPeriod.start, settings.use24HourClock)}
            </span>
          </p>
        )}
      </div>

      {/* Discreet Bottom Controls */}
      <div
        className={`flex flex-wrap items-center justify-center gap-3 pb-safe transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-20 hover:opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={onCycleDim}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950/90 px-4 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-900 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sun className="h-4 w-4 text-zinc-400" aria-hidden="true" />
          <span>Brightness {settings.dimPercent}%</span>
        </button>

        <button
          type="button"
          onClick={onToggleLockWidget}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            lockWidgetActive
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-zinc-800 bg-zinc-950/90 text-zinc-300 hover:bg-zinc-900 hover:text-white'
          }`}
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
          <span>Lock Widget: {lockWidgetActive ? 'ON' : 'OFF'}</span>
        </button>

        <button
          type="button"
          onClick={onExit}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Minimize2 className="h-4 w-4" aria-hidden="true" />
          <span>Exit Screensaver</span>
        </button>
      </div>
    </div>
  );
};
