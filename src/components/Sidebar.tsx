import { LayoutDashboard, FilePlus2, FolderKanban, X } from 'lucide-react';
import { BrandMark } from './BrandMark';

export type AppRoute = 'dashboard' | 'analyze' | 'projects' | 'workspace';

interface SidebarProps {
  activeRoute: AppRoute;
  projectCount: number;
  pendingClarifications: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: (route: Exclude<AppRoute, 'workspace'>) => void;
}

export function Sidebar({
  activeRoute,
  projectCount,
  pendingClarifications,
  mobileOpen,
  onCloseMobile,
  onNavigate,
}: SidebarProps) {
  const navItems: Array<{
    id: Exclude<AppRoute, 'workspace'>;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'analyze', label: 'New Analysis', icon: FilePlus2 },
    { id: 'projects', label: 'Saved Projects', icon: FolderKanban, count: projectCount },
  ];

  const handleSelect = (id: Exclude<AppRoute, 'workspace'>) => {
    onNavigate(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800/80 bg-[#0E1526] transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 rounded-md"
          >
            <BrandMark className="h-7 w-7 shrink-0" />
            <span className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap">
              BriefReady
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5">
          <p className="px-3 pb-2 text-xs font-medium text-slate-500">Workspace</p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeRoute === item.id ||
              (activeRoute === 'workspace' && item.id === 'projects');

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-cyan-400 whitespace-nowrap ${
                  isActive
                    ? 'bg-violet-500/15 text-slate-50'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-cyan-400' : 'text-slate-500'
                    }`}
                  />
                  {item.label}
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isActive ? 'text-cyan-300' : 'text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <div className="space-y-1 text-xs text-slate-400">
            <div className="flex items-center justify-between">
              <span>Pending questions</span>
              <span className="font-mono font-medium text-slate-200 tabular-nums">
                {pendingClarifications}
              </span>
            </div>
            <p className="pt-1 text-[11px] leading-relaxed text-slate-500">
              Saved locally in this browser. No sign-in required.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
