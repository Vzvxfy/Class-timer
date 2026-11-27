import React from 'react';
import {
  Clock,
  Lock,
  Monitor,
  PictureInPicture2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  formatTimeDisplay,
  PROFILE_LABELS,
  toMinutes,
} from '../data/defaultSchedules';
import {
  LunchOption,
  PeriodItem,
  ScheduleProfileKey,
  ScreensaverSettings,
  TimerStatus,
} from '../types/schedule';

interface TimerDashboardProps {
  now: Date;
  status: TimerStatus;
  activeSchedule: PeriodItem[];
  selectedLunch: LunchOption;
  selectedProfile: ScheduleProfileKey;
  screensaverSettings: ScreensaverSettings;
  lockWidgetActive: boolean;
  lockWidgetSupported: boolean;
  lockWidgetError: string | null;
  pipOpen: boolean;
  pipError: string | null;
  onChangeLunch: (lunch: LunchOption) => void;
  onChangeProfile: (profile: ScheduleProfileKey) => void;
  onOpenScreensaver: () => void;
  onToggleLockWidget: () => void;
  onTogglePiP: () => void;
  onUpdateScreensaverSettings: (patch: Partial<ScreensaverSettings>) => void;
  onOpenEditor: () => void;
}

const IDLE_OPTIONS = [
  { label: 'Off', value: 0 },
  { label: '30s', value: 30 },
  { label: '1m', value: 60 },
  { label: '5m', value: 300 },
];

export const TimerDashboard: React.FC<TimerDashboardProps> = ({
  now,
  status,
  activeSchedule,
  selectedLunch,
  selectedProfile,
  screensaverSettings,
  lockWidgetActive,
  lockWidgetSupported,
  lockWidgetError,
  pipOpen,
  pipError,
  onChangeLunch,
  onChangeProfile,
  onOpenScreensaver,
  onToggleLockWidget,
  onTogglePiP,
  onUpdateScreensaverSettings,
  onOpenEditor,
}) => {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const formattedClock = now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: !screensaverSettings.use24HourClock,
  });

  const actionError = lockWidgetError || pipError;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left Column: Focal Live Countdown + Lock Screen Controls */}
      <div className="space-y-6 lg:col-span-7">
        <section
          aria-label="Active Period Countdown"
          className="rounded-2xl border border-zinc-800/90 bg-[#131316] p-6 sm:p-8"
        >
          {/* Unboxed Status Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold tracking-wider uppercase">
            <div className="flex items-center gap-2" style={{ color: status.color }}>
              <span>{status.badge}</span>
              <span aria-hidden="true" className="text-zinc-600">
                ·
              </span>
              <span className="font-mono tabular-nums text-zinc-400 normal-case tracking-normal">
                {status.range}
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-xs font-medium text-zinc-400 tabular-nums normal-case tracking-normal">
              <Clock className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              <span>{formattedClock}</span>
            </div>
          </div>

          {/* Period Title & Giant Tabular Countdown */}
          <div className="mt-5">
            <h1 className="text-balance text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
              {status.title}
            </h1>
            <div
              className="mt-3 font-mono text-[clamp(3.75rem,13vw,6.25rem)] leading-none font-bold tracking-tighter tabular-nums"
              style={{ color: status.color }}
            >
              {status.timeStr}
            </div>
          </div>

          {/* Progress Track */}
          <div className="mt-6 space-y-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full transition-all duration-700 ease-out"
                style={{
                  width: `${status.progressPercent}%`,
                  backgroundColor: status.color,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-400 tabular-nums">
              <span>
                {status.phase === 'off_duty'
                  ? 'Schedule complete for today'
                  : `${Math.round(status.progressPercent)}% elapsed`}
              </span>
              {status.nextPeriod && status.phase !== 'passing' && (
                <span>
                  Up next: <strong className="font-medium text-zinc-200">{status.nextPeriod.name}</strong>{' '}
                  ({formatTimeDisplay(status.nextPeriod.start, screensaverSettings.use24HourClock)})
                </span>
              )}
            </div>
          </div>

          {/* Lunch Wave Segmented Selector */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800/80 pt-6">
            <span className="text-sm font-medium text-zinc-300">Lunch Wave</span>
            <div
              role="radiogroup"
              aria-label="Lunch wave selection"
              className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-900 p-1"
            >
              {(['A', 'B', 'C'] as LunchOption[]).map((lunch) => {
                const active = selectedLunch === lunch;
                return (
                  <button
                    key={lunch}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChangeLunch(lunch)}
                    className={`min-h-[44px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-zinc-100 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {lunch}-Lunch
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Lock Screen & Overlay Actions */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={onOpenScreensaver}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Monitor className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Screensaver</span>
            </button>

            <button
              type="button"
              onClick={onToggleLockWidget}
              disabled={!lockWidgetSupported}
              className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                lockWidgetActive
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Lock Widget: {lockWidgetActive ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={onTogglePiP}
              className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pipOpen
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              <PictureInPicture2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{pipOpen ? 'Close Mini' : 'Mini Overlay'}</span>
            </button>
          </div>

          {actionError && (
            <p role="alert" className="mt-3 text-xs font-medium text-rose-400">
              {actionError}
            </p>
          )}
        </section>

        {/* Screensaver & Lock Screen Preferences */}
        <section
          aria-label="Lock screen and screensaver settings"
          className="rounded-2xl border border-zinc-800/90 bg-[#131316] p-6"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-zinc-100">
              Lock Screen &amp; Screensaver
            </h2>
            <span className="text-xs text-zinc-500">OLED ready</span>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Use <strong className="font-medium text-zinc-200">Screensaver</strong> for a full-screen wake-locked clock on a desk or stand, or turn on{' '}
            <strong className="font-medium text-zinc-200">Lock Widget</strong> to display the live countdown in your device&apos;s lock-screen media player.
          </p>

          <div className="mt-5 space-y-4 border-t border-zinc-800/80 pt-5">
            {/* Auto-Idle Screensaver Timer */}
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="text-sm font-medium text-zinc-200">
                  Auto-start screensaver on idle
                </div>
                <div className="text-xs text-zinc-500">
                  Launches full-screen timer automatically after inactivity
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-zinc-900 p-1">
                {IDLE_OPTIONS.map((opt) => {
                  const active = screensaverSettings.autoIdleSeconds === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onUpdateScreensaverSettings({ autoIdleSeconds: opt.value })
                      }
                      className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-zinc-100 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Secondary Toggles */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                role="switch"
                aria-checked={screensaverSettings.burnInShift}
                onClick={() =>
                  onUpdateScreensaverSettings({
                    burnInShift: !screensaverSettings.burnInShift,
                  })
                }
                className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2 text-left text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-900 cursor-pointer"
              >
                <span>OLED Pixel Shift</span>
                <span
                  className={
                    screensaverSettings.burnInShift
                      ? 'font-semibold text-emerald-400'
                      : 'text-zinc-500'
                  }
                >
                  {screensaverSettings.burnInShift ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={screensaverSettings.showSeconds}
                onClick={() =>
                  onUpdateScreensaverSettings({
                    showSeconds: !screensaverSettings.showSeconds,
                  })
                }
                className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2 text-left text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-900 cursor-pointer"
              >
                <span>Clock Seconds</span>
                <span
                  className={
                    screensaverSettings.showSeconds
                      ? 'font-semibold text-emerald-400'
                      : 'text-zinc-500'
                  }
                >
                  {screensaverSettings.showSeconds ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={screensaverSettings.use24HourClock}
                onClick={() =>
                  onUpdateScreensaverSettings({
                    use24HourClock: !screensaverSettings.use24HourClock,
                  })
                }
                className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2 text-left text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-900 cursor-pointer"
              >
                <span>24-Hour Time</span>
                <span
                  className={
                    screensaverSettings.use24HourClock
                      ? 'font-semibold text-emerald-400'
                      : 'text-zinc-500'
                  }
                >
                  {screensaverSettings.use24HourClock ? 'On' : 'Off'}
                </span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Right Column: Today's Bell Schedule Timeline */}
      <aside
        aria-label="Today's bell schedule"
        className="rounded-2xl border border-zinc-800/90 bg-[#131316] p-6 lg:col-span-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-zinc-100">
            Today&apos;s Bell Schedule
          </h2>
          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Times</span>
          </button>
        </div>

        {/* Profile Selector */}
        <div className="mt-4">
          <label htmlFor="dashboard-profile-select" className="sr-only">
            Active schedule profile
          </label>
          <select
            id="dashboard-profile-select"
            value={selectedProfile}
            onChange={(e) => onChangeProfile(e.target.value as ScheduleProfileKey)}
            className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-sm font-medium text-zinc-100 focus:border-emerald-500 focus:outline-none"
          >
            {(Object.keys(PROFILE_LABELS) as ScheduleProfileKey[]).map((key) => (
              <option key={key} value={key}>
                {PROFILE_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        {/* Period Timeline List */}
        <ul className="mt-5 divide-y divide-zinc-800/80">
          {activeSchedule.length === 0 && (
            <li className="py-8 text-center text-sm text-zinc-500">
              No periods configured for this schedule.
            </li>
          )}
          {activeSchedule.map((period) => {
            const startMins = toMinutes(period.start);
            const endMins = toMinutes(period.end);
            const duration = Math.max(0, endMins - startMins);
            const isCurrent = status.currentPeriod?.id === period.id;
            const isNext = !isCurrent && status.nextPeriod?.id === period.id;
            const isDone = currentMinutes >= endMins;

            return (
              <li
                key={period.id}
                className={`flex items-center justify-between gap-4 py-3.5 transition-colors ${
                  isCurrent
                    ? '-mx-3 rounded-xl bg-zinc-900 px-3 ring-1 ring-emerald-500/30'
                    : ''
                } ${isDone ? 'opacity-45' : ''}`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`truncate text-sm font-semibold ${
                        isCurrent ? 'text-zinc-50' : 'text-zinc-200'
                      }`}
                    >
                      {period.name}
                    </span>
                    {isCurrent && (
                      <span
                        className="text-xs font-semibold"
                        style={{ color: status.color }}
                      >
                        · Live
                      </span>
                    )}
                    {isNext && (
                      <span className="text-xs font-medium text-amber-400">
                        · Next
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-zinc-400 tabular-nums">
                    {formatTimeDisplay(period.start, screensaverSettings.use24HourClock)} –{' '}
                    {formatTimeDisplay(period.end, screensaverSettings.use24HourClock)}
                  </div>
                </div>

                <div className="shrink-0 text-right font-mono text-xs tabular-nums">
                  {isCurrent ? (
                    <span style={{ color: status.color }} className="font-semibold">
                      {status.timeStr} left
                    </span>
                  ) : (
                    <span className="text-zinc-500">{duration}m</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
};
