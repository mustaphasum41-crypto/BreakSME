import { AlertTriangle, CheckCircle2, RotateCcw, Users } from 'lucide-react';
import type { BreakRecord, FloorId } from '../types';
import { formatBreakTypeLabel, formatCountdown } from '../utils/time';

interface FloorCapacityGridProps {
  activeBreaks: BreakRecord[];
  floorCapacityLimit: number;
  nowMs: number;
  onEndBreak: (breakId: string) => Promise<void>;
  endingId: string | null;
}

export function FloorCapacityGrid({
  activeBreaks,
  floorCapacityLimit,
  nowMs,
  onEndBreak,
  endingId,
}: FloorCapacityGridProps) {
  const floors: FloorId[] = ['3rd', '4th'];

  return (
    <section
      id="floor-status"
      aria-labelledby="floor-status-heading"
      className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2
              id="floor-status-heading"
              className="text-xl font-semibold tracking-tight text-slate-900"
            >
              Live Floor Capacity
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Maximum {floorCapacityLimit} concurrent breaks permitted per floor.
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="text-xs font-medium text-slate-500 block">Total Active</span>
            <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
              {activeBreaks.length}/{floorCapacityLimit * 2}
            </span>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {floors.map((floorId) => {
            const floorBreaks = activeBreaks.filter((b) => b.floor === floorId);
            const occupied = floorBreaks.length;
            const isFull = occupied >= floorCapacityLimit;
            const isNearlyFull = occupied === floorCapacityLimit - 1;
            const available = Math.max(0, floorCapacityLimit - occupied);

            return (
              <div key={floorId} className="py-5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <h3 className="text-base font-semibold text-slate-900 whitespace-nowrap">
                      {floorId} Floor
                    </h3>
                    <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                      {occupied}/{floorCapacityLimit} spots used
                    </span>
                  </div>

                  {isFull ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-red-100 border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-800 whitespace-nowrap shrink-0">
                      <AlertTriangle className="h-3.5 w-3.5 text-red-700" aria-hidden="true" />
                      Full (4/4)
                    </span>
                  ) : isNearlyFull ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-100 border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-900 whitespace-nowrap shrink-0">
                      <Users className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                      1 Spot Left
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-100 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-800 whitespace-nowrap shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      {available} Available
                    </span>
                  )}
                </div>

                {/* 4-slot capacity meter */}
                <div
                  className="grid grid-cols-4 gap-2 mb-3.5"
                  aria-label={`${floorId} Floor occupancy: ${occupied} of ${floorCapacityLimit}`}
                >
                  {Array.from({ length: floorCapacityLimit }).map((_, idx) => {
                    const isSlotOccupied = idx < occupied;
                    return (
                      <div
                        key={idx}
                        className={`h-2 rounded-sm transition-colors ${
                          isSlotOccupied
                            ? isFull
                              ? 'bg-red-600'
                              : 'bg-slate-900'
                            : 'bg-slate-200'
                        }`}
                      />
                    );
                  })}
                </div>

                {floorBreaks.length === 0 ? (
                  <p className="text-xs text-slate-500 py-1">
                    No active breaks on the {floorId} Floor right now.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {floorBreaks.map((item) => {
                      const remainingMs = Math.max(0, item.endsAt - nowMs);
                      return (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm"
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <span className="font-medium text-slate-900 truncate">
                              {item.smeName}
                            </span>
                            <span className="text-slate-400" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-xs text-slate-600 whitespace-nowrap">
                              {formatBreakTypeLabel(item.breakType)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                              {formatCountdown(remainingMs)}
                            </span>
                            <button
                              type="button"
                              disabled={endingId === item.id}
                              onClick={() => onEndBreak(item.id)}
                              title="Return / End Break Early"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              Return
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
