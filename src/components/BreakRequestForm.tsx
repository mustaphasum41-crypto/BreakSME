import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Coffee, MapPin, Utensils } from 'lucide-react';
import type { BreakRecord, BreakType, FloorId, SME } from '../types';

interface BreakRequestFormProps {
  smes: SME[];
  activeBreaks: BreakRecord[];
  floorCapacityLimit: number;
  onStartBreak: (payload: {
    smeId: string;
    breakType: BreakType;
    floor: FloorId;
  }) => Promise<boolean>;
}

export function BreakRequestForm({
  smes,
  activeBreaks,
  floorCapacityLimit,
  onStartBreak,
}: BreakRequestFormProps) {
  const [selectedSmeId, setSelectedSmeId] = useState<string>('');
  const [breakType, setBreakType] = useState<BreakType>('short');
  const [floor, setFloor] = useState<FloorId>('3rd');
  const [submitting, setSubmitting] = useState(false);

  const activeBySmeId = useMemo(() => {
    const map = new Map<string, BreakRecord>();
    for (const item of activeBreaks) {
      map.set(item.smeId, item);
    }
    return map;
  }, [activeBreaks]);

  const floorCounts = useMemo(() => {
    let third = 0;
    let fourth = 0;
    for (const item of activeBreaks) {
      if (item.floor === '3rd') third += 1;
      if (item.floor === '4th') fourth += 1;
    }
    return { '3rd': third, '4th': fourth };
  }, [activeBreaks]);

  const selectedSmeActiveBreak = selectedSmeId ? activeBySmeId.get(selectedSmeId) : undefined;
  const selectedFloorCount = floorCounts[floor];
  const isSelectedFloorFull = selectedFloorCount >= floorCapacityLimit;

  const canSubmit =
    Boolean(selectedSmeId) &&
    !selectedSmeActiveBreak &&
    !isSelectedFloorFull &&
    !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const ok = await onStartBreak({
        smeId: selectedSmeId,
        breakType,
        floor,
      });
      if (ok) {
        setSelectedSmeId('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="request-break"
      aria-labelledby="request-break-heading"
      className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8"
    >
      <div className="mb-6">
        <h2
          id="request-break-heading"
          className="text-xl font-semibold tracking-tight text-slate-900"
        >
          Request a Break
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Select your name (or a colleague’s name), break type, and preferred floor.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label
            htmlFor="sme-select"
            className="block text-sm font-medium text-slate-800 mb-2"
          >
            Employee (SME) Name
          </label>
          <select
            id="sme-select"
            value={selectedSmeId}
            onChange={(e) => setSelectedSmeId(e.target.value)}
            className="w-full min-h-[48px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
          >
            <option value="">Select employee name...</option>
            {smes.map((sme) => {
              const active = activeBySmeId.get(sme.id);
              return (
                <option key={sme.id} value={sme.id}>
                  {sme.name}
                  {active ? ` — On break (${active.floor} Floor)` : ''}
                </option>
              );
            })}
          </select>
          {smes.length === 0 && (
            <p className="mt-2 text-xs text-amber-700">
              No SMEs are currently on the roster. An Admin can add employees from the Admin Portal.
            </p>
          )}
          {selectedSmeActiveBreak && (
            <div
              role="status"
              className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" aria-hidden="true" />
              <span>
                {selectedSmeActiveBreak.smeName} already has an active break on the{' '}
                {selectedSmeActiveBreak.floor} Floor. End their current break before starting a new one.
              </span>
            </div>
          )}
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-800 mb-2">
            Break Type
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Break Type">
            <button
              type="button"
              role="radio"
              aria-checked={breakType === 'short'}
              onClick={() => setBreakType('short')}
              className={`min-h-[68px] flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                breakType === 'short'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Coffee
                  className={`h-5 w-5 shrink-0 ${
                    breakType === 'short' ? 'text-blue-300' : 'text-slate-500'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold whitespace-nowrap">Short Break</div>
                  <div
                    className={`text-xs font-mono tabular-nums ${
                      breakType === 'short' ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    Max 20 min
                  </div>
                </div>
              </div>
              {breakType === 'short' && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={breakType === 'lunch'}
              onClick={() => setBreakType('lunch')}
              className={`min-h-[68px] flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                breakType === 'lunch'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Utensils
                  className={`h-5 w-5 shrink-0 ${
                    breakType === 'lunch' ? 'text-blue-300' : 'text-slate-500'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold whitespace-nowrap">Lunch Break</div>
                  <div
                    className={`text-xs font-mono tabular-nums ${
                      breakType === 'lunch' ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    Max 1 hr 10 min
                  </div>
                </div>
              </div>
              {breakType === 'lunch' && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-800 mb-2">
            Select Floor
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Floor Selection">
            {(['3rd', '4th'] as const).map((floorOption) => {
              const count = floorCounts[floorOption];
              const isFull = count >= floorCapacityLimit;
              const isSelected = floor === floorOption;
              const spotsLeft = Math.max(0, floorCapacityLimit - count);

              return (
                <button
                  key={floorOption}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setFloor(floorOption)}
                  className={`min-h-[76px] flex flex-col justify-between gap-2 rounded-lg border px-4 py-3 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? isFull
                        ? 'border-red-600 bg-red-50/70 text-slate-900 ring-1 ring-red-600'
                        : 'border-slate-900 bg-slate-50 text-slate-900 ring-1 ring-slate-900'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap">
                      <MapPin className="h-4 w-4 text-slate-500" aria-hidden="true" />
                      {floorOption} Floor
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold font-mono tabular-nums whitespace-nowrap ${
                        isFull
                          ? 'bg-red-100 text-red-800 border border-red-200'
                          : count === floorCapacityLimit - 1
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {count}/{floorCapacityLimit}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {isFull
                      ? 'Full capacity — no open spots'
                      : `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} available`}
                  </div>
                </button>
              );
            })}
          </div>

          {isSelectedFloorFull && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
              <span>
                This floor is currently at full capacity (4/4). Please wait until a colleague
                returns or select the other floor.
              </span>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
          {submitting
            ? 'Starting Break...'
            : isSelectedFloorFull
              ? `${floor} Floor Full (4/4)`
              : `Start ${breakType === 'short' ? 'Short Break (20m)' : 'Lunch Break (1h 10m)'}`}
        </button>
      </form>
    </section>
  );
}
