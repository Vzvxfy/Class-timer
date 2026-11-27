import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, Clock3, Monitor } from 'lucide-react';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ScheduleEditor } from './components/ScheduleEditor';
import { ScreensaverOverlay } from './components/ScreensaverOverlay';
import { TimerDashboard } from './components/TimerDashboard';
import {
  computeTimerStatus,
  createDefaultSchedules,
  createPeriodId,
  getDefaultProfileForDate,
  isLunchSplitProfile,
  normalizeScheduleStore,
  resolveActiveSchedule,
  toMinutes,
} from './data/defaultSchedules';
import { useLockScreenWidget } from './hooks/useLockScreenWidget';
import { usePictureInPicture } from './hooks/usePictureInPicture';
import { useWakeLock } from './hooks/useWakeLock';
import {
  LunchOption,
  PeriodItem,
  ScheduleProfileKey,
  ScheduleStore,
  ScreensaverSettings,
} from './types/schedule';

type ActiveView = 'timer' | 'editor';

const DEFAULT_SCREENSAVER_SETTINGS: ScreensaverSettings = {
  autoIdleSeconds: 0,
  dimPercent: 100,
  burnInShift: true,
  showSeconds: false,
  use24HourClock: false,
};

const DIM_LEVELS = [100, 75, 50, 35];

function loadInitialSchedules(): ScheduleStore {
  try {
    const saved = localStorage.getItem('user_schedules');
    if (saved) {
      return normalizeScheduleStore(JSON.parse(saved));
    }
  } catch {
    // Fallback to defaults
  }
  return createDefaultSchedules();
}

function loadInitialLunch(): LunchOption {
  try {
    const saved = localStorage.getItem('user_lunch');
    if (saved === 'A' || saved === 'B' || saved === 'C') {
      return saved;
    }
  } catch {
    // Fallback
  }
  return 'A';
}

function loadInitialScreensaverSettings(): ScreensaverSettings {
  try {
    const saved = localStorage.getItem('user_screensaver_settings');
    if (saved) {
      return {
        ...DEFAULT_SCREENSAVER_SETTINGS,
        ...(JSON.parse(saved) as Partial<ScreensaverSettings>),
      };
    }
  } catch {
    // Fallback
  }
  return DEFAULT_SCREENSAVER_SETTINGS;
}

export default function App() {
  const [schedules, setSchedules] = useState<ScheduleStore>(loadInitialSchedules);
  const [selectedLunch, setSelectedLunch] = useState<LunchOption>(loadInitialLunch);
  const [selectedProfile, setSelectedProfile] = useState<ScheduleProfileKey>(() =>
    getDefaultProfileForDate(),
  );
  const [activeSchedule, setActiveSchedule] = useState<PeriodItem[]>(() =>
    resolveActiveSchedule(
      loadInitialSchedules(),
      getDefaultProfileForDate(),
      loadInitialLunch(),
    ),
  );
  const [screensaverSettings, setScreensaverSettings] = useState<ScreensaverSettings>(
    loadInitialScreensaverSettings,
  );
  const [activeView, setActiveView] = useState<ActiveView>('timer');
  const [screensaverOpen, setScreensaverOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  const wakeLock = useWakeLock();

  // Tick every second aligned cleanly
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Re-sync activeSchedule when profile, lunch, or saved store changes
  useEffect(() => {
    setActiveSchedule(resolveActiveSchedule(schedules, selectedProfile, selectedLunch));
  }, [schedules, selectedProfile, selectedLunch]);

  const status = useMemo(
    () =>
      computeTimerStatus(
        activeSchedule,
        now,
        screensaverSettings.use24HourClock,
      ),
    [activeSchedule, now, screensaverSettings.use24HourClock],
  );

  // Sync browser tab title
  useEffect(() => {
    document.title = `${status.timeStr} · ${status.title}`;
  }, [status.timeStr, status.title]);

  const lockWidget = useLockScreenWidget(status);
  const pip = usePictureInPicture(status);

  const openScreensaver = useCallback(
    async (withFullscreen = true) => {
      setScreensaverOpen(true);
      await wakeLock.requestWakeLock();
      if (withFullscreen && document.documentElement.requestFullscreen) {
        try {
          if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
          }
        } catch {
          // Fullscreen may be unavailable on iOS Safari or non-gesture idle triggers
        }
      }
    },
    [wakeLock],
  );

  const exitScreensaver = useCallback(async () => {
    setScreensaverOpen(false);
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    }
    await wakeLock.releaseWakeLock();
  }, [wakeLock]);

  // Escape key exits screensaver
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && screensaverOpen) {
        void exitScreensaver();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screensaverOpen, exitScreensaver]);

  // Sync if user exits native fullscreen via browser gesture
  useEffect(() => {
    const onFullscreenChange = () => {
      // Keep screensaver open even if fullscreen wasn't used, only release if desired
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Auto-start screensaver on idle
  useEffect(() => {
    const idleSecs = screensaverSettings.autoIdleSeconds;
    if (!idleSecs || screensaverOpen) return;

    let idleTimer: number | undefined;
    const resetIdleTimer = () => {
      if (idleTimer) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        void openScreensaver(false);
      }, idleSecs * 1000);
    };

    resetIdleTimer();
    window.addEventListener('mousemove', resetIdleTimer);
    window.addEventListener('touchstart', resetIdleTimer, { passive: true });
    window.addEventListener('keydown', resetIdleTimer);
    window.addEventListener('pointerdown', resetIdleTimer);

    return () => {
      if (idleTimer) window.clearTimeout(idleTimer);
      window.removeEventListener('mousemove', resetIdleTimer);
      window.removeEventListener('touchstart', resetIdleTimer);
      window.removeEventListener('keydown', resetIdleTimer);
      window.removeEventListener('pointerdown', resetIdleTimer);
    };
  }, [screensaverSettings.autoIdleSeconds, screensaverOpen, openScreensaver]);

  const handleChangeLunch = (lunch: LunchOption) => {
    setSelectedLunch(lunch);
    try {
      localStorage.setItem('user_lunch', lunch);
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleUpdateScreensaverSettings = (patch: Partial<ScreensaverSettings>) => {
    setScreensaverSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('user_screensaver_settings', JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleCycleDim = () => {
    const currentIdx = DIM_LEVELS.indexOf(screensaverSettings.dimPercent);
    const nextDim = DIM_LEVELS[(currentIdx + 1) % DIM_LEVELS.length];
    handleUpdateScreensaverSettings({ dimPercent: nextDim });
  };

  const handleUpdateRow = (
    index: number,
    field: 'name' | 'start' | 'end',
    value: string,
  ) => {
    setActiveSchedule((prev) => {
      const copy = [...prev];
      if (!copy[index]) return prev;
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleAddRow = () => {
    setActiveSchedule((prev) => {
      const next = [
        ...prev,
        { id: createPeriodId(), name: 'New Period', start: '12:00', end: '13:00' },
      ];
      return next.sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
    });
  };

  const handleDeleteRow = (index: number) => {
    setActiveSchedule((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveSchedule = () => {
    const sorted = [...activeSchedule].sort(
      (a, b) => toMinutes(a.start) - toMinutes(b.start),
    );
    setSchedules((prev) => {
      const next = structuredClone(prev);
      const currentProfile = next[selectedProfile];
      if (!isLunchSplitProfile(currentProfile)) {
        next[selectedProfile] = sorted;
      } else {
        if (!currentProfile.custom) currentProfile.custom = {};
        currentProfile.custom[selectedLunch] = sorted;
      }
      try {
        localStorage.setItem('user_schedules', JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleResetDefaults = () => {
    try {
      localStorage.removeItem('user_schedules');
    } catch {
      // Ignore
    }
    const fresh = createDefaultSchedules();
    setSchedules(fresh);
    setActiveSchedule(resolveActiveSchedule(fresh, selectedProfile, selectedLunch));
  };

  return (
    <div className="min-h-dvh bg-[#09090b] text-zinc-100 pb-20 md:pb-10">
      {/* Top Bar Contract: 3 zones (Wordmark — Clean Nav Links — 1 Primary Action) */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('timer');
            }}
            className="text-base font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 sm:text-lg"
          >
            Class Timer DTV
          </a>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium md:flex"
          >
            <button
              type="button"
              onClick={() => setActiveView('timer')}
              className={`min-h-[40px] px-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'timer'
                  ? 'text-zinc-100 underline decoration-emerald-500 decoration-2 underline-offset-8'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Live Timer
            </button>
            <button
              type="button"
              onClick={() => setActiveView('editor')}
              className={`min-h-[40px] px-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'editor'
                  ? 'text-zinc-100 underline decoration-emerald-500 decoration-2 underline-offset-8'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Bell Editor
            </button>
            <button
              type="button"
              onClick={() => void openScreensaver(true)}
              className="min-h-[40px] px-1 text-zinc-400 transition-colors hover:text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Screensaver
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action (PWA Install when available, else Screensaver CTA) */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton
              fallback={
                <button
                  type="button"
                  onClick={() => void openScreensaver(true)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Monitor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Screensaver</span>
                </button>
              }
            />
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="top" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {activeView === 'timer' ? (
          <TimerDashboard
            now={now}
            status={status}
            activeSchedule={activeSchedule}
            selectedLunch={selectedLunch}
            selectedProfile={selectedProfile}
            screensaverSettings={screensaverSettings}
            lockWidgetActive={lockWidget.isActive}
            lockWidgetSupported={lockWidget.isSupported}
            lockWidgetError={lockWidget.error}
            pipOpen={pip.isOpen}
            pipError={pip.error}
            onChangeLunch={handleChangeLunch}
            onChangeProfile={setSelectedProfile}
            onOpenScreensaver={() => void openScreensaver(true)}
            onToggleLockWidget={() => void lockWidget.toggle()}
            onTogglePiP={() => void pip.toggle()}
            onUpdateScreensaverSettings={handleUpdateScreensaverSettings}
            onOpenEditor={() => setActiveView('editor')}
          />
        ) : (
          <ScheduleEditor
            schedules={schedules}
            selectedProfile={selectedProfile}
            selectedLunch={selectedLunch}
            activeSchedule={activeSchedule}
            onChangeProfile={setSelectedProfile}
            onChangeLunch={handleChangeLunch}
            onUpdateRow={handleUpdateRow}
            onAddRow={handleAddRow}
            onDeleteRow={handleDeleteRow}
            onSave={handleSaveSchedule}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>

      {/* Mobile Thumb-Zone Bottom Navigation (< 15% combined viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-zinc-800/90 bg-[#09090b]/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-14 grid-cols-3 items-center">
          <button
            type="button"
            onClick={() => setActiveView('timer')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
              activeView === 'timer' ? 'text-emerald-400' : 'text-zinc-400'
            }`}
          >
            <Clock3 className="h-5 w-5" aria-hidden="true" />
            <span>Timer</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('editor')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
              activeView === 'editor' ? 'text-emerald-400' : 'text-zinc-400'
            }`}
          >
            <CalendarClock className="h-5 w-5" aria-hidden="true" />
            <span>Schedule</span>
          </button>

          <button
            type="button"
            onClick={() => void openScreensaver(true)}
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-zinc-400 transition-colors hover:text-zinc-100 cursor-pointer"
          >
            <Monitor className="h-5 w-5" aria-hidden="true" />
            <span>Screensaver</span>
          </button>
        </div>
      </nav>

      {/* Fullscreen Always-On Lock Screen / Screensaver Overlay */}
      <ScreensaverOverlay
        isOpen={screensaverOpen}
        now={now}
        status={status}
        settings={screensaverSettings}
        wakeLockActive={wakeLock.isLocked}
        lockWidgetActive={lockWidget.isActive}
        onToggleLockWidget={() => void lockWidget.toggle()}
        onCycleDim={handleCycleDim}
        onExit={() => void exitScreensaver()}
      />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />
    </div>
  );
}
