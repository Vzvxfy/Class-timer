import {
  LunchOption,
  LunchSplitProfile,
  PeriodItem,
  ScheduleProfileData,
  ScheduleProfileKey,
  ScheduleStore,
  TimerStatus,
} from '../types/schedule';

export const PROFILE_LABELS: Record<ScheduleProfileKey, string> = {
  regular: 'Mon–Tue–Thu–Fri Schedule',
  wednesday: 'Wednesday Schedule',
  earlyRelease: 'Early Release Schedule',
  lateStartEarlyRelease: 'Late Start / Early Release',
};

export const PROFILE_SHORT_LABELS: Record<ScheduleProfileKey, string> = {
  regular: 'Regular Day',
  wednesday: 'Wednesday',
  earlyRelease: 'Early Release',
  lateStartEarlyRelease: 'Late Start / Early',
};

export function createPeriodId(): string {
  return `p_${Math.random().toString(36).slice(2, 9)}`;
}

function withIds(items: Array<{ name: string; start: string; end: string }>): PeriodItem[] {
  return items.map((item, idx) => ({
    id: `${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${idx}`,
    name: item.name,
    start: item.start,
    end: item.end,
  }));
}

export function createDefaultSchedules(): ScheduleStore {
  return {
    regular: {
      base: withIds([
        { name: '1st Hour', start: '07:25', end: '08:38' },
        { name: '2nd Hour', start: '08:43', end: '09:41' },
        { name: '3rd Hour', start: '09:46', end: '10:44' },
        { name: '5th Hour', start: '12:25', end: '13:23' },
        { name: '6th Hour', start: '13:28', end: '14:26' },
        { name: 'DTV', start: '14:26', end: '14:36' },
      ]),
      lunches: {
        A: withIds([
          { name: 'A-Lunch', start: '10:49', end: '11:16' },
          { name: '4th Hour', start: '11:21', end: '12:20' },
        ]),
        B: withIds([
          { name: '4th Hour (Pt 1)', start: '10:49', end: '11:21' },
          { name: 'B-Lunch', start: '11:21', end: '11:48' },
          { name: '4th Hour (Pt 2)', start: '11:48', end: '12:20' },
        ]),
        C: withIds([
          { name: '4th Hour', start: '10:49', end: '11:53' },
          { name: 'C-Lunch', start: '11:53', end: '12:20' },
        ]),
      },
    },
    wednesday: {
      base: withIds([
        { name: '1st Hour', start: '09:30', end: '10:08' },
        { name: '2nd Hour', start: '10:13', end: '10:51' },
        { name: '3rd Hour', start: '10:56', end: '11:34' },
        { name: '5th Hour', start: '13:09', end: '13:47' },
        { name: '6th Hour', start: '13:52', end: '14:36' },
      ]),
      lunches: {
        A: withIds([
          { name: 'A-Lunch', start: '11:39', end: '12:04' },
          { name: '4th Hour', start: '12:09', end: '13:04' },
        ]),
        B: withIds([
          { name: '4th Hour (Pt 1)', start: '11:39', end: '12:09' },
          { name: 'B-Lunch', start: '12:09', end: '12:34' },
          { name: '4th Hour (Pt 2)', start: '12:34', end: '13:04' },
        ]),
        C: withIds([
          { name: '4th Hour', start: '11:39', end: '12:39' },
          { name: 'C-Lunch', start: '12:39', end: '13:04' },
        ]),
      },
    },
    lateStartEarlyRelease: withIds([
      { name: '1st Hour', start: '09:30', end: '10:00' },
      { name: '2nd Hour', start: '10:04', end: '10:34' },
      { name: '3rd Hour', start: '10:38', end: '11:08' },
      { name: '4th Hour', start: '11:12', end: '11:42' },
      { name: '5th Hour', start: '11:46', end: '12:16' },
      { name: '6th Hour', start: '12:20', end: '12:50' },
    ]),
    earlyRelease: {
      base: withIds([
        { name: '1st Hour', start: '07:25', end: '08:05' },
        { name: '2nd Hour', start: '08:10', end: '08:50' },
        { name: '3rd Hour', start: '08:55', end: '09:35' },
        { name: '5th Hour', start: '09:40', end: '10:20' },
        { name: '6th Hour', start: '11:55', end: '12:36' },
      ]),
      lunches: {
        A: withIds([
          { name: 'A-Lunch', start: '10:25', end: '10:50' },
          { name: '4th Hour', start: '10:55', end: '11:50' },
        ]),
        B: withIds([
          { name: '4th Hour (Pt 1)', start: '10:25', end: '10:55' },
          { name: 'B-Lunch', start: '10:55', end: '11:20' },
          { name: '4th Hour (Pt 2)', start: '11:25', end: '11:50' },
        ]),
        C: withIds([
          { name: '4th Hour', start: '10:25', end: '11:20' },
          { name: 'C-Lunch', start: '11:25', end: '11:50' },
        ]),
      },
    },
  };
}

export function isLunchSplitProfile(
  profile: ScheduleProfileData | undefined,
): profile is LunchSplitProfile {
  return Boolean(profile && !Array.isArray(profile) && 'base' in profile && 'lunches' in profile);
}

function ensureIds(items: Array<Partial<PeriodItem>>): PeriodItem[] {
  return items.map((item, idx) => ({
    id: item.id || `legacy_${idx}_${createPeriodId()}`,
    name: item.name || 'Period',
    start: item.start || '08:00',
    end: item.end || '09:00',
  }));
}

export function normalizeScheduleStore(raw: unknown): ScheduleStore {
  const defaults = createDefaultSchedules();
  if (!raw || typeof raw !== 'object') return defaults;
  const record = raw as Record<string, unknown>;

  const keys: ScheduleProfileKey[] = [
    'regular',
    'wednesday',
    'earlyRelease',
    'lateStartEarlyRelease',
  ];

  for (const key of keys) {
    const val = record[key];
    if (!val) continue;
    if (Array.isArray(val)) {
      defaults[key] = ensureIds(val as Array<Partial<PeriodItem>>);
    } else if (typeof val === 'object' && 'base' in val && 'lunches' in val) {
      const obj = val as LunchSplitProfile;
      const custom: Partial<Record<LunchOption, PeriodItem[]>> = {};
      if (obj.custom) {
        (['A', 'B', 'C'] as LunchOption[]).forEach((lunch) => {
          const customArr = obj.custom?.[lunch];
          if (Array.isArray(customArr)) {
            custom[lunch] = ensureIds(customArr);
          }
        });
      }
      defaults[key] = {
        base: ensureIds(obj.base || []),
        lunches: {
          A: ensureIds(obj.lunches?.A || []),
          B: ensureIds(obj.lunches?.B || []),
          C: ensureIds(obj.lunches?.C || []),
        },
        custom: Object.keys(custom).length > 0 ? custom : undefined,
      };
    }
  }

  return defaults;
}

export function toMinutes(timeStr: string): number {
  const parts = timeStr.split(':');
  const h = Number(parts[0] || 0);
  const m = Number(parts[1] || 0);
  return h * 60 + m;
}

export function formatSeconds(secs: number): string {
  const safeSecs = Math.max(0, Math.floor(secs));
  const h = Math.floor(safeSecs / 3600);
  const m = Math.floor((safeSecs % 3600) / 60);
  const s = safeSecs % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatTimeDisplay(timeStr: string, use24h = false): string {
  const [hRaw, mRaw] = timeStr.split(':').map(Number);
  if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return timeStr;
  if (use24h) {
    return `${String(hRaw).padStart(2, '0')}:${String(mRaw).padStart(2, '0')}`;
  }
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h12}:${String(mRaw).padStart(2, '0')} ${period}`;
}

export function resolveActiveSchedule(
  schedules: ScheduleStore,
  profileKey: ScheduleProfileKey,
  selectedLunch: LunchOption,
): PeriodItem[] {
  const defaults = createDefaultSchedules();
  const profile = schedules[profileKey] || defaults[profileKey];

  if (Array.isArray(profile)) {
    return [...profile].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  }

  if (profile.custom && profile.custom[selectedLunch]) {
    return [...(profile.custom[selectedLunch] || [])].sort(
      (a, b) => toMinutes(a.start) - toMinutes(b.start),
    );
  }

  const lunchPeriods = profile.lunches[selectedLunch] || [];
  return [...profile.base, ...lunchPeriods].sort(
    (a, b) => toMinutes(a.start) - toMinutes(b.start),
  );
}

export function getDefaultProfileForDate(date = new Date()): ScheduleProfileKey {
  return date.getDay() === 3 ? 'wednesday' : 'regular';
}

export function computeTimerStatus(
  activeSchedule: PeriodItem[],
  now: Date,
  use24HourClock = false,
): TimerStatus {
  const currentTotalSecs =
    now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  for (let i = 0; i < activeSchedule.length; i++) {
    const period = activeSchedule[i];
    const startSecs = toMinutes(period.start) * 60;
    const endSecs = toMinutes(period.end) * 60;

    if (currentTotalSecs >= startSecs && currentTotalSecs < endSecs) {
      const remaining = endSecs - currentTotalSecs;
      const total = Math.max(1, endSecs - startSecs);
      const elapsed = total - remaining;
      const isWarning = remaining <= 60;
      const nextPeriod = i + 1 < activeSchedule.length ? activeSchedule[i + 1] : null;

      return {
        phase: isWarning ? 'warning' : 'in_class',
        title: period.name,
        timeStr: formatSeconds(remaining),
        badge: isWarning ? 'FINAL MINUTE' : 'IN CLASS',
        color: isWarning ? '#ff1744' : '#00e676',
        range: `${formatTimeDisplay(period.start, use24HourClock)} – ${formatTimeDisplay(
          period.end,
          use24HourClock,
        )}`,
        remainingSeconds: remaining,
        totalSeconds: total,
        progressPercent: Math.min(100, Math.max(0, (elapsed / total) * 100)),
        currentPeriod: period,
        nextPeriod,
      };
    }

    if (currentTotalSecs < startSecs) {
      const remaining = startSecs - currentTotalSecs;
      const prevEndSecs = i > 0 ? toMinutes(activeSchedule[i - 1].end) * 60 : Math.max(0, startSecs - 1800);
      const total = Math.max(1, startSecs - prevEndSecs);
      const elapsed = Math.max(0, currentTotalSecs - prevEndSecs);

      return {
        phase: 'passing',
        title: `Next: ${period.name}`,
        timeStr: formatSeconds(remaining),
        badge: 'PASSING PERIOD',
        color: '#ff9800',
        range: `Starts at ${formatTimeDisplay(period.start, use24HourClock)}`,
        remainingSeconds: remaining,
        totalSeconds: total,
        progressPercent: Math.min(100, Math.max(0, (elapsed / total) * 100)),
        currentPeriod: null,
        nextPeriod: period,
      };
    }
  }

  return {
    phase: 'off_duty',
    title: 'Classes Completed',
    timeStr: '--:--',
    badge: 'OFF DUTY',
    color: '#9e9e9e',
    range: 'No further classes scheduled today',
    remainingSeconds: 0,
    totalSeconds: 1,
    progressPercent: 100,
    currentPeriod: null,
    nextPeriod: null,
  };
}
