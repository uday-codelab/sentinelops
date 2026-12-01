import React from 'react';
import { 
  LayoutDashboard, 
  Cpu, 
  ShieldAlert, 
  Layers, 
  ChevronLeft, 
  ChevronRight, 
  Database,
  Radio
} from 'lucide-react';
import { NavView } from '../types/sentinel';

interface SidebarProps {
  currentView: NavView;
  onSelectView: (view: NavView) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  incidentCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onSelectView,
  isCollapsed,
  onToggleCollapse,
  incidentCount,
}) => {
  const NAV_ITEMS: Array<{ id: NavView; label: string; icon: React.FC<{ className?: string }>; badge?: string | number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'detector_lab', label: 'Detector Lab', icon: Cpu, badge: '3-Way' },
    { id: 'incidents', label: 'Incidents', icon: ShieldAlert, badge: incidentCount > 0 ? incidentCount : undefined },
    { id: 'integrations', label: 'Integrations', icon: Layers },
  ];

  return (
    <aside
      className={`border-r transition-all duration-200 flex flex-col justify-between select-none z-20 ${
        isCollapsed ? 'w-14' : 'w-52'
      } border-zinc-800 bg-[#0C0E12] dark:border-zinc-800/80 dark:bg-[#0C0E12] border-slate-200 bg-white`}
    >
      {/* Top Branding Section */}
      <div>
        <div className="h-12 border-b border-zinc-800 dark:border-zinc-800/80 border-slate-200 px-3.5 flex items-center justify-between">
          {!isCollapsed && (
            <div className="flex items-center space-x-2 overflow-hidden">
              <div className="w-6 h-6 rounded bg-zinc-800 dark:bg-zinc-800 flex items-center justify-center font-mono font-bold text-xs text-sky-400 border border-zinc-700">
                S
              </div>
              <span className="font-mono font-bold text-xs tracking-wider uppercase text-slate-900 dark:text-zinc-100 truncate">
                SentinelOps
              </span>
            </div>
          )}
          {isCollapsed && (
            <div className="w-6 h-6 mx-auto rounded bg-zinc-800 dark:bg-zinc-800 flex items-center justify-center font-mono font-bold text-xs text-sky-400 border border-zinc-700">
              S
            </div>
          )}

          <button
            onClick={onToggleCollapse}
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 dark:hover:text-zinc-100 hover:bg-zinc-800/50 dark:hover:bg-zinc-800 transition-colors"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="p-2 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectView(item.id)}
                className={`w-full flex items-center rounded px-2.5 py-1.5 text-xs font-medium transition-colors group ${
                  isActive
                    ? 'bg-slate-100 text-slate-900 dark:bg-zinc-800 dark:text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/40'
                }`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-sky-500 dark:text-sky-400' : 'text-slate-400 group-hover:text-slate-600 dark:text-zinc-400 dark:group-hover:text-zinc-200'}`} />
                {!isCollapsed && (
                  <div className="ml-2.5 flex-1 flex items-center justify-between overflow-hidden">
                    <span className="truncate">{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-200 text-slate-700 dark:bg-zinc-700 dark:text-zinc-200 font-semibold">
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Telemetry Health Status */}
      {!isCollapsed && (
        <div className="p-3 border-t border-slate-200 dark:border-zinc-800/80 text-[10px] font-mono text-slate-500 dark:text-zinc-400 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center">
              <Radio className="w-3 h-3 mr-1 text-emerald-500 dark:text-emerald-400" /> Prometheus
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">15s Scrape</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center">
              <Database className="w-3 h-3 mr-1 text-sky-500 dark:text-sky-400" /> TimescaleDB
            </span>
            <span className="text-slate-700 dark:text-zinc-300">Connected</span>
          </div>
        </div>
      )}
    </aside>
  );
};
