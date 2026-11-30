import { LogIn, LogOut } from 'lucide-react';

interface HeaderProps {
  isAdmin: boolean;
  onOpenAdminLogin: () => void;
  onAdminLogout: () => void;
  activeView: 'employee' | 'admin';
  onSelectView: (view: 'employee' | 'admin') => void;
}

export function Header({
  isAdmin,
  onOpenAdminLogin,
  onAdminLogout,
  activeView,
  onSelectView,
}: HeaderProps) {
  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    if (activeView !== 'employee') {
      e.preventDefault();
      onSelectView('employee');
      requestAnimationFrame(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#request-break"
          onClick={(e) => handleAnchorClick(e, 'request-break')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900 rounded"
        >
          BreakDesk
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#request-break"
            onClick={(e) => handleAnchorClick(e, 'request-break')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeView === 'employee' ? 'text-slate-900' : ''
            }`}
          >
            Request Break
          </a>
          <a
            href="#floor-status"
            onClick={(e) => handleAnchorClick(e, 'floor-status')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Floor Capacity
          </a>
          <a
            href="#active-breaks"
            onClick={(e) => handleAnchorClick(e, 'active-breaks')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Active Timers
          </a>
          <a
            href="#break-history"
            onClick={(e) => handleAnchorClick(e, 'break-history')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Break History
          </a>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onSelectView(activeView === 'admin' ? 'employee' : 'admin')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer ${
                activeView === 'admin'
                  ? 'text-blue-700 underline underline-offset-4 decoration-2'
                  : ''
              }`}
            >
              Admin Dashboard
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {isAdmin ? (
            <button
              type="button"
              onClick={onAdminLogout}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Admin Logout
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Admin Login
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
