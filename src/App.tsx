import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ActiveBreakTracker } from './components/ActiveBreakTracker';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLoginModal } from './components/AdminLoginModal';
import { BreakHistoryTable } from './components/BreakHistoryTable';
import { BreakRequestForm } from './components/BreakRequestForm';
import { FloorCapacityGrid } from './components/FloorCapacityGrid';
import { Header } from './components/Header';
import { ToastContainer } from './components/ToastContainer';
import type { BreakType, DashboardState, FloorId, ToastMessage } from './types';
import { getLocalOperationalDay } from './utils/time';

export default function App() {
  const [dashboard, setDashboard] = useState<DashboardState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [endingId, setEndingId] = useState<string | null>(null);

  // Admin session stored strictly in React memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string>('Admin');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [activeView, setActiveView] = useState<'employee' | 'admin'>('employee');

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastLocalOpDayRef = useRef<string>(getLocalOperationalDay(Date.now()));

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 5000);
    },
    [dismissToast],
  );

  const fetchState = useCallback(async (isInitial = false) => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const response = await fetch(`/api/state?tz=${encodeURIComponent(tz)}`);
      if (!response.ok) {
        throw new Error('Failed to load office break state');
      }
      const data = (await response.json()) as DashboardState;
      setDashboard(data);
      setLoadError(null);
    } catch {
      if (isInitial) {
        setLoadError('Unable to connect to BreakDesk server. Please refresh to retry.');
      }
    } finally {
      if (isInitial) setLoading(false);
    }
  }, []);

  // Initial load + 2.5s polling for multi-device real-time floor sync
  useEffect(() => {
    void fetchState(true);
    const pollInterval = window.setInterval(() => {
      void fetchState(false);
    }, 2500);
    return () => window.clearInterval(pollInterval);
  }, [fetchState]);

  // 1s live countdown tick + 7:00 AM daily reset detection
  useEffect(() => {
    const tickInterval = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);

      const currentLocalOpDay = getLocalOperationalDay(currentNow);
      if (currentLocalOpDay !== lastLocalOpDayRef.current) {
        lastLocalOpDayRef.current = currentLocalOpDay;
        void fetchState(false);
        pushToast({
          variant: 'info',
          title: 'Daily 7:00 AM Reset Complete',
          description: 'Break history and floor spots have been cleared for the new day.',
        });
      }
    }, 1000);

    return () => window.clearInterval(tickInterval);
  }, [fetchState, pushToast]);

  const activeBreaks = useMemo(() => {
    if (!dashboard) return [];
    return dashboard.breaks.filter(
      (b) => b.status === 'Active' && b.endsAt > nowMs,
    );
  }, [dashboard, nowMs]);

  const handleStartBreak = async (payload: {
    smeId: string;
    breakType: BreakType;
    floor: FloorId;
  }): Promise<boolean> => {
    try {
      const response = await fetch('/api/breaks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        record?: { smeName: string; floor: FloorId; durationMinutes: number };
        state?: DashboardState;
        error?: string;
        code?: string;
      };

      if (!response.ok) {
        pushToast({
          variant: data.code === 'FLOOR_FULL' ? 'warning' : 'error',
          title: data.code === 'FLOOR_FULL' ? 'Floor at Full Capacity' : 'Unable to Start Break',
          description: data.error || 'Could not initiate break.',
        });
        void fetchState(false);
        return false;
      }

      if (data.state) {
        setDashboard(data.state);
      }
      if (data.record) {
        pushToast({
          variant: 'success',
          title: `Break Started · ${data.record.smeName}`,
          description: `${data.record.floor} Floor reserved (${data.record.durationMinutes} min timer running).`,
        });
      }
      return true;
    } catch {
      pushToast({
        variant: 'error',
        title: 'Network Error',
        description: 'Could not reach the server. Please try again.',
      });
      return false;
    }
  };

  const handleEndBreak = async (breakId: string) => {
    setEndingId(breakId);
    try {
      const response = await fetch(`/api/breaks/${encodeURIComponent(breakId)}/end`, {
        method: 'POST',
      });
      const data = (await response.json()) as {
        record?: { smeName: string; floor: FloorId };
        state?: DashboardState;
        error?: string;
      };

      if (!response.ok) {
        pushToast({
          variant: 'error',
          title: 'Could Not End Break',
          description: data.error || 'Please try again.',
        });
        return;
      }

      if (data.state) {
        setDashboard(data.state);
      }
      if (data.record) {
        pushToast({
          variant: 'info',
          title: `Returned · ${data.record.smeName}`,
          description: `${data.record.floor} Floor spot is now available.`,
        });
      }
    } catch {
      pushToast({
        variant: 'error',
        title: 'Network Error',
        description: 'Could not update break status.',
      });
    } finally {
      setEndingId(null);
    }
  };

  const handleAdminLoginSuccess = (token: string, username: string) => {
    setAdminToken(token);
    setAdminUsername(username);
    setLoginModalOpen(false);
    setActiveView('admin');
    pushToast({
      variant: 'success',
      title: 'Signed In as Admin',
      description: 'SME roster management and live floor override controls are unlocked.',
    });
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    setActiveView('employee');
    pushToast({
      variant: 'info',
      title: 'Signed Out',
      description: 'Returned to standard employee dashboard.',
    });
  };

  const handleExpiredAdminSession = () => {
    setAdminToken(null);
    setActiveView('employee');
    setLoginModalOpen(true);
    pushToast({
      variant: 'warning',
      title: 'Admin Session Expired',
      description: 'Please sign in again to continue.',
    });
  };

  const handleAddSme = async (name: string): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const response = await fetch('/api/admin/smes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ name }),
      });

      if (response.status === 401) {
        handleExpiredAdminSession();
        return false;
      }

      const data = (await response.json()) as {
        sme?: { name: string };
        state?: DashboardState;
        error?: string;
      };

      if (!response.ok) {
        pushToast({
          variant: 'error',
          title: 'Could Not Add SME',
          description: data.error || 'Please check the name and try again.',
        });
        return false;
      }

      if (data.state) setDashboard(data.state);
      pushToast({
        variant: 'success',
        title: 'SME Added to Roster',
        description: `${data.sme?.name ?? name} is now selectable in the break dropdown.`,
      });
      return true;
    } catch {
      pushToast({
        variant: 'error',
        title: 'Network Error',
        description: 'Could not add employee.',
      });
      return false;
    }
  };

  const handleRemoveSme = async (id: string, name: string) => {
    if (!adminToken) return;
    try {
      const response = await fetch(`/api/admin/smes/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      if (response.status === 401) {
        handleExpiredAdminSession();
        return;
      }

      const data = (await response.json()) as {
        state?: DashboardState;
        error?: string;
      };

      if (!response.ok) {
        pushToast({
          variant: 'error',
          title: 'Could Not Remove SME',
          description: data.error || 'Please try again.',
        });
        return;
      }

      if (data.state) setDashboard(data.state);
      pushToast({
        variant: 'info',
        title: 'SME Removed',
        description: `${name} has been removed from the roster.`,
      });
    } catch {
      pushToast({
        variant: 'error',
        title: 'Network Error',
        description: 'Could not remove employee.',
      });
    }
  };

  const handleForceEndBreak = async (breakId: string, smeName: string) => {
    if (!adminToken) return;
    try {
      const response = await fetch(
        `/api/admin/breaks/${encodeURIComponent(breakId)}/force-end`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        },
      );

      if (response.status === 401) {
        handleExpiredAdminSession();
        return;
      }

      const data = (await response.json()) as {
        state?: DashboardState;
        error?: string;
      };

      if (!response.ok) {
        pushToast({
          variant: 'error',
          title: 'Override Failed',
          description: data.error || 'Could not force-end break.',
        });
        return;
      }

      if (data.state) setDashboard(data.state);
      pushToast({
        variant: 'warning',
        title: `Break Force-Ended · ${smeName}`,
        description: 'Floor spot has been freed immediately.',
      });
    } catch {
      pushToast({
        variant: 'error',
        title: 'Network Error',
        description: 'Could not reach server.',
      });
    }
  };

  const handleManualResetDay = async () => {
    if (!adminToken) return;
    try {
      const response = await fetch('/api/admin/reset-day', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      if (response.status === 401) {
        handleExpiredAdminSession();
        return;
      }

      const data = (await response.json()) as {
        state?: DashboardState;
        error?: string;
      };

      if (!response.ok) {
        pushToast({
          variant: 'error',
          title: 'Reset Failed',
          description: data.error || 'Unable to reset daily log.',
        });
        return;
      }

      if (data.state) setDashboard(data.state);
      pushToast({
        variant: 'info',
        title: 'Daily Log Reset',
        description: 'All active breaks and today’s history have been cleared.',
      });
    } catch {
      pushToast({
        variant: 'error',
        title: 'Network Error',
        description: 'Could not reset daily log.',
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        isAdmin={Boolean(adminToken)}
        onOpenAdminLogin={() => setLoginModalOpen(true)}
        onAdminLogout={handleAdminLogout}
        activeView={activeView}
        onSelectView={setActiveView}
      />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {loading ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading break dashboard">
            <div className="h-12 w-72 rounded-lg bg-slate-200 animate-pulse" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-96 rounded-xl bg-white border border-slate-200 animate-pulse" />
              <div className="h-96 rounded-xl bg-white border border-slate-200 animate-pulse" />
            </div>
            <div className="h-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
          </div>
        ) : loadError || !dashboard ? (
          <div className="rounded-xl bg-white border border-red-200 p-8 text-center max-w-lg mx-auto my-12">
            <h1 className="text-lg font-semibold text-slate-900">
              Connection Unavailable
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {loadError || 'Unable to load dashboard data.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void fetchState(true);
              }}
              className="mt-5 min-h-[44px] rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : adminToken && activeView === 'admin' ? (
          <AdminDashboard
            smes={dashboard.smes}
            activeBreaks={activeBreaks}
            floorCapacityLimit={dashboard.floorCapacityLimit}
            operationalDay={dashboard.operationalDay}
            nowMs={nowMs}
            onAddSme={handleAddSme}
            onRemoveSme={handleRemoveSme}
            onForceEndBreak={handleForceEndBreak}
            onManualResetDay={handleManualResetDay}
            onBackToEmployeeView={() => setActiveView('employee')}
          />
        ) : (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 max-w-2xl [text-wrap:balance]">
                  Office Break &amp; Floor Capacity
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                  <span>3rd &amp; 4th Floor Scheduling</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-xs tabular-nums">
                    4 Spots Max / Floor
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Daily Reset 7:00 AM</span>
                </div>
              </div>

              {adminToken && (
                <button
                  type="button"
                  onClick={() => setActiveView('admin')}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-900 hover:bg-blue-100 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
                >
                  <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  Open Admin Dashboard ({adminUsername})
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <BreakRequestForm
                smes={dashboard.smes}
                activeBreaks={activeBreaks}
                floorCapacityLimit={dashboard.floorCapacityLimit}
                onStartBreak={handleStartBreak}
              />

              <FloorCapacityGrid
                activeBreaks={activeBreaks}
                floorCapacityLimit={dashboard.floorCapacityLimit}
                nowMs={nowMs}
                onEndBreak={handleEndBreak}
                endingId={endingId}
              />
            </div>

            <ActiveBreakTracker
              activeBreaks={activeBreaks}
              nowMs={nowMs}
              onEndBreak={handleEndBreak}
              endingId={endingId}
            />

            <BreakHistoryTable
              breaks={dashboard.breaks}
              operationalDay={dashboard.operationalDay}
              nowMs={nowMs}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>BreakDesk Office Operations</span>
          <span>Automated daily reset at 7:00 AM local office time</span>
        </div>
      </footer>

      <AdminLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onLoginSuccess={handleAdminLoginSuccess}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
