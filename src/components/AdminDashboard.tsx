import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { BreakRecord, FloorId, SME } from '../types';
import {
  formatBreakTypeLabel,
  formatClockTime,
  formatCountdown,
} from '../utils/time';

interface AdminDashboardProps {
  smes: SME[];
  activeBreaks: BreakRecord[];
  floorCapacityLimit: number;
  operationalDay: string;
  nowMs: number;
  onAddSme: (name: string) => Promise<boolean>;
  onRemoveSme: (id: string, name: string) => Promise<void>;
  onForceEndBreak: (breakId: string, smeName: string) => Promise<void>;
  onManualResetDay: () => Promise<void>;
  onBackToEmployeeView: () => void;
}

export function AdminDashboard({
  smes,
  activeBreaks,
  floorCapacityLimit,
  operationalDay,
  nowMs,
  onAddSme,
  onRemoveSme,
  onForceEndBreak,
  onManualResetDay,
  onBackToEmployeeView,
}: AdminDashboardProps) {
  const [newSmeName, setNewSmeName] = useState('');
  const [rosterSearch, setRosterSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [forcingId, setForcingId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const activeBySmeId = useMemo(() => {
    const map = new Map<string, BreakRecord>();
    for (const item of activeBreaks) {
      map.set(item.smeId, item);
    }
    return map;
  }, [activeBreaks]);

  const filteredSmes = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    if (!q) return smes;
    return smes.filter((s) => s.name.toLowerCase().includes(q));
  }, [smes, rosterSearch]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSmeName.trim();
    if (!trimmed || adding) return;
    setAdding(true);
    try {
      const ok = await onAddSme(trimmed);
      if (ok) {
        setNewSmeName('');
      }
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (sme: SME) => {
    setRemovingId(sme.id);
    try {
      await onRemoveSme(sme.id, sme.name);
    } finally {
      setRemovingId(null);
    }
  };

  const handleForceEnd = async (record: BreakRecord) => {
    setForcingId(record.id);
    try {
      await onForceEndBreak(record.id, record.smeName);
    } finally {
      setForcingId(null);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await onManualResetDay();
      setConfirmReset(false);
    } finally {
      setResetting(false);
    }
  };

  const floors: FloorId[] = ['3rd', '4th'];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <button
            type="button"
            onClick={onBackToEmployeeView}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Employee Break View
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Admin Operations Panel
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage the active SME roster, monitor live 3rd &amp; 4th floor breaks, and override active sessions.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Today’s Log
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5">
              <span className="text-xs font-medium text-red-900 whitespace-nowrap">
                Clear {operationalDay} log?
              </span>
              <button
                type="button"
                disabled={resetting}
                onClick={handleReset}
                className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {resetting ? 'Clearing...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Floor Monitor */}
        <section
          aria-labelledby="admin-floor-monitor-heading"
          className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6 sm:p-8"
        >
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2
                id="admin-floor-monitor-heading"
                className="text-xl font-semibold tracking-tight text-slate-900"
              >
                Live Floor Monitor
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Real-time occupant status with manager force-end override.
              </p>
            </div>
            <span className="font-mono text-sm font-semibold tabular-nums text-slate-800 whitespace-nowrap">
              {activeBreaks.length} Active
            </span>
          </div>

          <div className="space-y-6">
            {floors.map((floorId) => {
              const occupants = activeBreaks.filter((b) => b.floor === floorId);
              const isFull = occupants.length >= floorCapacityLimit;

              return (
                <div
                  key={floorId}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-base font-semibold text-slate-900">
                        {floorId} Floor
                      </h3>
                      <span className="font-mono text-xs tabular-nums text-slate-500">
                        {occupants.length}/{floorCapacityLimit} Occupied
                      </span>
                    </div>

                    {isFull ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-red-100 border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-800 whitespace-nowrap">
                        <AlertTriangle className="h-3.5 w-3.5 text-red-700" aria-hidden="true" />
                        Full Capacity
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-100 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-800 whitespace-nowrap">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                        {floorCapacityLimit - occupants.length} Open
                      </span>
                    )}
                  </div>

                  {occupants.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">
                      No employees currently on break on the {floorId} Floor.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                      {occupants.map((item) => {
                        const remainingMs = Math.max(0, item.endsAt - nowMs);
                        return (
                          <div
                            key={item.id}
                            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-900 truncate">
                                {item.smeName}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                                <span>{formatBreakTypeLabel(item.breakType)}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  Started {formatClockTime(item.startedAt)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono font-semibold tabular-nums text-slate-900">
                                  {formatCountdown(remainingMs)} left
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={forcingId === item.id}
                              onClick={() => handleForceEnd(item)}
                              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <ShieldAlert className="h-3.5 w-3.5 text-red-700" aria-hidden="true" />
                              {forcingId === item.id ? 'Ending...' : 'Force End Break'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* SME Management Roster */}
        <section
          aria-labelledby="admin-roster-heading"
          className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6 sm:p-8"
        >
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2
                id="admin-roster-heading"
                className="text-xl font-semibold tracking-tight text-slate-900"
              >
                SME Management Roster
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Add or remove employees from the break request dropdown.
              </p>
            </div>
            <span className="font-mono text-sm font-semibold tabular-nums text-slate-800 whitespace-nowrap">
              {smes.length} Total
            </span>
          </div>

          <form onSubmit={handleAddSubmit} className="flex items-stretch gap-2 mb-5">
            <label htmlFor="new-sme-name" className="sr-only">
              New SME Name
            </label>
            <input
              id="new-sme-name"
              type="text"
              value={newSmeName}
              onChange={(e) => setNewSmeName(e.target.value)}
              placeholder="Enter new SME full name..."
              maxLength={60}
              className="flex-1 min-w-0 min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            />
            <button
              type="submit"
              disabled={!newSmeName.trim() || adding}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {adding ? 'Adding...' : 'Add SME'}
            </button>
          </form>

          <div className="relative mb-3">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={rosterSearch}
              onChange={(e) => setRosterSearch(e.target.value)}
              placeholder="Search roster..."
              aria-label="Search SME roster"
              className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none"
            />
          </div>

          {filteredSmes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
              <UserPlus className="mx-auto h-5 w-5 text-slate-400 mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-700">
                {smes.length === 0 ? 'Roster is empty' : 'No matching employees'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {smes.length === 0
                  ? 'Add an SME above to populate the employee dropdown.'
                  : 'Try another search term.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto pr-1">
              {filteredSmes.map((sme) => {
                const activeBreak = activeBySmeId.get(sme.id);
                return (
                  <li
                    key={sme.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {sme.name}
                      </div>
                      {activeBreak && (
                        <div className="text-xs text-emerald-700 font-medium">
                          On break · {activeBreak.floor} Floor
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={removingId === sme.id}
                      onClick={() => handleRemove(sme)}
                      aria-label={`Remove ${sme.name}`}
                      className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
