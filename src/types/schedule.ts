export type LunchOption = 'A' | 'B' | 'C';

export type ScheduleProfileKey =
  | 'regular'
  | 'wednesday'
  | 'earlyRelease'
  | 'lateStartEarlyRelease';

export interface PeriodItem {
  id: string;
  name: string;
  start: string; // HH:MM (24h)
  end: string;   // HH:MM (24h)
}

export interface LunchSplitProfile {
  base: PeriodItem[];
  lunches: Record<LunchOption, PeriodItem[]>;
  custom?: Partial<Record<LunchOption, PeriodItem[]>>;
}

export type ScheduleProfileData = LunchSplitProfile | PeriodItem[];

export type ScheduleStore = Record<ScheduleProfileKey, ScheduleProfileData>;

export type TimerPhase = 'in_class' | 'warning' | 'passing' | 'off_duty';

export interface TimerStatus {
  phase: TimerPhase;
  title: string;
  timeStr: string;
  badge: string;
  color: string;
  range: string;
  remainingSeconds: number;
  totalSeconds: number;
  progressPercent: number;
  currentPeriod: PeriodItem | null;
  nextPeriod: PeriodItem | null;
}

export interface ScreensaverSettings {
  autoIdleSeconds: number; // 0 = off, 30, 60, 300
  dimPercent: number;      // 30, 50, 75, 100
  burnInShift: boolean;
  showSeconds: boolean;
  use24HourClock: boolean;
}
