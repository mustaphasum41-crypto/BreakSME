import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Search } from 'lucide-react';
import type { BreakRecord, FloorId } from '../types';
import {
  formatBreakTypeLabel,
  formatClockTime,
  formatDurationElapsed,
} from '../utils/time';

interface BreakHistoryTableProps {
  breaks: BreakRecord[];
  operationalDay: string;
  nowMs: number;
}

export function BreakHistoryTable({
  breaks,
  operationalDay,
  nowMs,
}: BreakHistoryTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Completed'>('all');
  const [floorFilter, setFloorFilter] = useState<'all' | FloorId>('all');

  const filteredBreaks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return breaks.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (floorFilter !== 'all' && item.floor !== floorFilter) return false;
      if (q && !item.smeName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [breaks, searchQuery, statusFilter, floorFilter]);

  return (
    <section
      id="break-history"
      aria-labelledby="break-history-heading"
      className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div>
          <h2
            id="break-history-heading"
            className="text-xl font-semibold tracking-tight text-slate-900"
          >
            Break History Log
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums">Shift Date: {operationalDay}</span>
            <span aria-hidden="true">·</span>
            <span>Auto-resets daily at 7:00 AM</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{breaks.length} total entries</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by SME..."
              aria-label="Filter break history by employee name"
              className="w-full sm:w-48 min-h-[40px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            />
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200"
            role="group"
            aria-label="Status filter"
          >
            {(['all', 'Active', 'Completed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'all' ? 'All' : status}
              </button>
            ))}
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200"
            role="group"
            aria-label="Floor filter"
          >
            {(['all', '3rd', '4th'] as const).map((floorOpt) => (
              <button
                key={floorOpt}
                type="button"
                onClick={() => setFloorFilter(floorOpt)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  floorFilter === floorOpt
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {floorOpt === 'all' ? 'All Floors' : `${floorOpt} Floor`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredBreaks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            {breaks.length === 0
              ? 'No breaks have been logged yet today'
              : 'No break entries match your current filters'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {breaks.length === 0
              ? 'New break requests will appear here with start times, durations, and completion status.'
              : 'Try clearing the search input or switching the status and floor filters.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto -mx-6 sm:mx-0">
          <div className="inline-block min-w-full align-middle px-6 sm:px-0">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th scope="col" className="py-3 pr-4">
                    SME Name
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Break Type
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Floor
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Start Time
                  </th>
                  <th scope="col" className="py-3 px-4">
                    End Time / Duration
                  </th>
                  <th scope="col" className="py-3 pl-4 text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredBreaks.map((item) => {
                  const isActive = item.status === 'Active';
                  const durationText = isActive
                    ? `${formatDurationElapsed(item.startedAt, nowMs)} elapsed`
                    : item.endedAt
                      ? `${formatClockTime(item.endedAt)} · ${formatDurationElapsed(
                          item.startedAt,
                          item.endedAt,
                        )}`
                      : 'Completed';

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                        {item.smeName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {formatBreakTypeLabel(item.breakType)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {item.floor} Floor
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {formatClockTime(item.startedAt)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {durationText}
                      </td>
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-100 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                            <Clock className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700">
                            <CheckCircle2 className="h-3 w-3 text-slate-500" aria-hidden="true" />
                            Completed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
