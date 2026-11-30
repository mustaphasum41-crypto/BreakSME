import { Clock, RotateCcw } from 'lucide-react';
import type { BreakRecord } from '../types';
import {
  formatBreakTypeLabel,
  formatClockTime,
  formatCountdown,
} from '../utils/time';

interface ActiveBreakTrackerProps {
  activeBreaks: BreakRecord[];
  nowMs: number;
  onEndBreak: (breakId: string) => Promise<void>;
  endingId: string | null;
}

export function ActiveBreakTracker({
  activeBreaks,
  nowMs,
  onEndBreak,
  endingId,
}: ActiveBreakTrackerProps) {
  return (
    <section
      id="active-breaks"
      aria-labelledby="active-breaks-heading"
      className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
        <div>
          <h2
            id="active-breaks-heading"
            className="text-xl font-semibold tracking-tight text-slate-900"
          >
            Active Break Timers
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Live countdowns for colleagues currently away from desk. End a break early upon return to free up the floor spot.
          </p>
        </div>
        <div className="text-sm font-mono tabular-nums text-slate-700 whitespace-nowrap shrink-0">
          {activeBreaks.length} {activeBreaks.length === 1 ? 'active break' : 'active breaks'}
        </div>
      </div>

      {activeBreaks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center">
          <Clock className="mx-auto h-6 w-6 text-slate-400 mb-2" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-700">
            No active breaks in progress
          </p>
          <p className="mt-1 text-xs text-slate-500">
            All 8 break spots across the 3rd and 4th floors are currently open.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeBreaks.map((item) => {
            const totalMs = item.durationMinutes * 60 * 1000;
            const remainingMs = Math.max(0, item.endsAt - nowMs);
            const progressPct = Math.min(100, Math.max(0, ((totalMs - remainingMs) / totalMs) * 100));
            const isLowTime = remainingMs <= 120_000;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-slate-900 truncate">
                      {item.smeName}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                      <span>{formatBreakTypeLabel(item.breakType)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.floor} Floor</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Started {formatClockTime(item.startedAt)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                        isLowTime ? 'text-amber-700' : 'text-slate-900'
                      }`}
                    >
                      {formatCountdown(remainingMs)}
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums">
                      Ends {formatClockTime(item.endsAt)}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full transition-all duration-500 ${
                        isLowTime ? 'bg-amber-600' : 'bg-blue-700'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <button
                    type="button"
                    disabled={endingId === item.id}
                    onClick={() => onEndBreak(item.id)}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                  >
                    <RotateCcw className="h-4 w-4 text-slate-600" aria-hidden="true" />
                    {endingId === item.id ? 'Ending Break...' : 'Return / End Break Early'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
