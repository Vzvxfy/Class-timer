import React, { useState } from 'react';
import { Check, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import {
  isLunchSplitProfile,
  PROFILE_LABELS,
} from '../data/defaultSchedules';
import {
  LunchOption,
  PeriodItem,
  ScheduleProfileKey,
  ScheduleStore,
} from '../types/schedule';

interface ScheduleEditorProps {
  schedules: ScheduleStore;
  selectedProfile: ScheduleProfileKey;
  selectedLunch: LunchOption;
  activeSchedule: PeriodItem[];
  onChangeProfile: (profile: ScheduleProfileKey) => void;
  onChangeLunch: (lunch: LunchOption) => void;
  onUpdateRow: (index: number, field: 'name' | 'start' | 'end', value: string) => void;
  onAddRow: () => void;
  onDeleteRow: (index: number) => void;
  onSave: () => void;
  onResetDefaults: () => void;
}

export const ScheduleEditor: React.FC<ScheduleEditorProps> = ({
  schedules,
  selectedProfile,
  selectedLunch,
  activeSchedule,
  onChangeProfile,
  onChangeLunch,
  onUpdateRow,
  onAddRow,
  onDeleteRow,
  onSave,
  onResetDefaults,
}) => {
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const profileData = schedules[selectedProfile];
  const hasLunchSplit = isLunchSplitProfile(profileData);

  const handleSave = () => {
    onSave();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <section
      aria-label="Bell Schedule Editor"
      className="rounded-2xl border border-zinc-800/90 bg-[#131316] p-6 sm:p-8"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-100 sm:text-2xl">
            Schedule Presets Setup
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Customize bell times for each schedule profile and save locally for offline use.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onAddRow}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Period</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Save Schedule</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Profile & Lunch Wave Selectors */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:max-w-sm">
          <label
            htmlFor="editor-profile-select"
            className="block text-xs font-medium text-zinc-400"
          >
            Schedule Profile
          </label>
          <select
            id="editor-profile-select"
            value={selectedProfile}
            onChange={(e) => onChangeProfile(e.target.value as ScheduleProfileKey)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-sm font-medium text-zinc-100 focus:border-emerald-500 focus:outline-none"
          >
            {(Object.keys(PROFILE_LABELS) as ScheduleProfileKey[]).map((key) => (
              <option key={key} value={key}>
                {PROFILE_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        {hasLunchSplit && (
          <div>
            <span className="block text-xs font-medium text-zinc-400">
              Lunch Wave
            </span>
            <div
              role="radiogroup"
              aria-label="Editor lunch wave selection"
              className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-zinc-900 p-1"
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
                    className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
        )}
      </div>

      {/* Editable Period Rows */}
      <div className="mt-6 divide-y divide-zinc-800/80 border-t border-b border-zinc-800/80">
        {activeSchedule.length === 0 && (
          <div className="py-10 text-center text-sm text-zinc-500">
            No periods in this profile yet. Click Add Period to create one.
          </div>
        )}

        {activeSchedule.map((item, index) => (
          <div
            key={item.id}
            className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-12 sm:items-center"
          >
            <div className="sm:col-span-5">
              <label
                htmlFor={`period-name-${item.id}`}
                className="mb-1 block text-xs text-zinc-500 sm:hidden"
              >
                Class / Period Name
              </label>
              <input
                id={`period-name-${item.id}`}
                type="text"
                value={item.name}
                onChange={(e) => onUpdateRow(index, 'name', e.target.value)}
                placeholder="Period Name"
                className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:col-span-5">
              <div>
                <label
                  htmlFor={`period-start-${item.id}`}
                  className="mb-1 block text-xs text-zinc-500 sm:hidden"
                >
                  Start Time
                </label>
                <input
                  id={`period-start-${item.id}`}
                  type="time"
                  value={item.start}
                  onChange={(e) => onUpdateRow(index, 'start', e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor={`period-end-${item.id}`}
                  className="mb-1 block text-xs text-zinc-500 sm:hidden"
                >
                  End Time
                </label>
                <input
                  id={`period-end-${item.id}`}
                  type="time"
                  value={item.end}
                  onChange={(e) => onUpdateRow(index, 'end', e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end sm:col-span-2">
              <button
                type="button"
                onClick={() => onDeleteRow(index)}
                aria-label={`Delete ${item.name}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Footer Actions */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <span className="text-xs text-zinc-500">
          Changes take effect immediately on the live timer; click Save Schedule to persist across reloads.
        </span>

        {!confirmResetOpen ? (
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-amber-300">
              Reset all schedules?
            </span>
            <button
              type="button"
              onClick={() => {
                onResetDefaults();
                setConfirmResetOpen(false);
              }}
              className="min-h-[40px] rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-400 cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="min-h-[40px] rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
