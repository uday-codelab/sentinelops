import React from 'react';
import { 
  Flame, 
  Sun, 
  Moon, 
  Plus, 
  Radio 
} from 'lucide-react';
import { SystemStatusResponse, NavView } from '../types/sentinel';

interface NavbarProps {
  status: SystemStatusResponse | null;
  currentView: NavView;
  pollInterval: number;
  setPollInterval: (ms: number) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenChaosDrawer: () => void;
  onOpenConnectModal: () => void;
  autoHealActive?: boolean;
}

const VIEW_TITLES: Record<NavView, string> = {
  overview: 'Overview / Live Service Mesh',
  detector_lab: 'Detector Lab / 3-Way Strategy Benchmark',
  incidents: 'Incidents / Suppression Audit Log',
  integrations: 'Integrations / Telemetry SDK & Policies',
};

export const Navbar: React.FC<NavbarProps> = ({
  status,
  currentView,
  pollInterval,
  setPollInterval,
  isDark,
  onToggleTheme,
  onOpenChaosDrawer,
  onOpenConnectModal,
  autoHealActive = false,
}) => {
  const isPrecursorActive = status?.precursor_active ?? false;
  const isBurstSuppressed = status?.burst_suppressed_active ?? false;

  return (
    <header className="h-12 border-b border-slate-200 dark:border-zinc-800/80 bg-white dark:bg-[#0C0E12] px-4 flex items-center justify-between select-none z-30 transition-colors">
      {/* Left: View Breadcrumb & Live Cluster Health */}
      <div className="flex items-center space-x-3">
        <span className="font-mono font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-zinc-100">
          {VIEW_TITLES[currentView]}
        </span>

        <div className="h-3.5 w-px bg-slate-200 dark:bg-zinc-800" />

        {/* Live Cluster Health Pill */}
        <div className="flex items-center space-x-2 text-[11px] font-mono">
          {isPrecursorActive ? (
            <span className="inline-flex items-center text-amber-500 dark:text-amber-400 font-bold animate-pulse">
              <span className="w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-400 mr-1.5" />
              PRECURSOR DETECTED
            </span>
          ) : isBurstSuppressed ? (
            <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5" />
              BURST SUPPRESSED
            </span>
          ) : (
            <span className="inline-flex items-center text-slate-600 dark:text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5" />
              CLUSTER HEALTHY
            </span>
          )}

          {/* Autonomous Remediation Pill */}
          {autoHealActive && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse" />
              AUTO-HEAL ON
            </span>
          )}
        </div>
      </div>

      {/* Right Controls & Action Buttons */}
      <div className="flex items-center space-x-2 text-xs">
        {/* Stream Interval Toggle */}
        <div className="flex items-center bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded px-1 py-0.5 space-x-0.5">
          <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-mono px-1 flex items-center">
            <Radio className="w-2.5 h-2.5 mr-1 text-sky-500 dark:text-sky-400 animate-pulse" />
            STREAM:
          </span>
          {[1000, 2000, 5000].map((ms) => (
            <button
              key={ms}
              onClick={() => setPollInterval(ms)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
                pollInterval === ms 
                  ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 font-bold shadow-xs' 
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              {ms / 1000}s
            </button>
          ))}
        </div>

        {/* Theme Toggle (Sun / Moon) */}
        <button
          onClick={onToggleTheme}
          className="h-7 w-7 rounded border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900 flex items-center justify-center text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
          title={isDark ? 'Switch to Precision Light' : 'Switch to Obsidian Carbon'}
        >
          {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
        </button>

        {/* Simulate Incident Button (Opens Chaos Drawer) */}
        <button
          onClick={onOpenChaosDrawer}
          className="h-7 px-2.5 rounded text-xs font-mono font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 transition-colors inline-flex items-center shadow-xs"
        >
          <Flame className="w-3.5 h-3.5 mr-1.5 text-amber-500 dark:text-amber-400" />
          Simulate Incident
        </button>

        {/* Connect Service Button (Single + icon without duplicate text bug) */}
        <button
          onClick={onOpenConnectModal}
          className="h-7 px-2.5 rounded text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white transition-colors inline-flex items-center shadow-xs"
        >
          <Plus className="w-3.5 h-3.5 mr-1 text-white dark:text-zinc-950" />
          Connect Service
        </button>
      </div>
    </header>
  );
};
