import React, { useEffect } from 'react';
import { 
  X, 
  Flame, 
  RotateCcw, 
  Zap, 
  HardDrive, 
  Clock, 
  Layers, 
  Play, 
  Square, 
  Cpu
} from 'lucide-react';

interface ChaosDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerScenario: (scenario: 'flash_crowd' | 'memory_leak' | 'gateway_timeout' | 'cascade_failure' | 'reset') => void;
  onToggleTraffic: () => void;
  onRetrainModel: () => void;
  isTrafficActive: boolean;
  loading: boolean;
}

export const ChaosDrawer: React.FC<ChaosDrawerProps> = ({
  isOpen,
  onClose,
  onTriggerScenario,
  onToggleTraffic,
  onRetrainModel,
  isTrafficActive,
  loading,
}) => {
  // ESC listener to close drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        onClick={onClose} 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
      />

      {/* Slide-over panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white dark:bg-[#12151C] border-l border-slate-200 dark:border-zinc-800/90 shadow-2xl flex flex-col justify-between">
          {/* Header */}
          <div className="p-4 border-b border-slate-200 dark:border-zinc-800/80 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-1.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-500 dark:text-amber-400">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-mono font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                  CHAOS INJECTION LAB
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Trigger standardized empirical failure modes
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded text-slate-400 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-4 space-y-4 overflow-y-auto flex-1">
            {/* Quick Actions (Load, Retrain, Reset) */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 block font-semibold">
                SYSTEM LOAD & CONTROLS
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={onToggleTraffic}
                  disabled={loading}
                  className={`p-2.5 rounded text-xs font-mono font-medium border text-left flex items-center justify-between transition-colors ${
                    isTrafficActive
                      ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                      : 'bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span className="flex items-center">
                    {isTrafficActive ? (
                      <Square className="w-3.5 h-3.5 mr-1.5 fill-current text-amber-500 dark:text-amber-400" />
                    ) : (
                      <Play className="w-3.5 h-3.5 mr-1.5 fill-current text-emerald-600 dark:text-emerald-400" />
                    )}
                    {isTrafficActive ? 'Stop Traffic' : 'Start Traffic'}
                  </span>
                  <span className="text-[9px] text-slate-500 dark:text-zinc-400 font-mono">1-4 rps</span>
                </button>

                <button
                  onClick={onRetrainModel}
                  disabled={loading}
                  className="p-2.5 rounded text-xs font-mono font-medium border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors flex items-center justify-between"
                >
                  <span className="flex items-center">
                    <Cpu className="w-3.5 h-3.5 mr-1.5 text-slate-500 dark:text-zinc-400" />
                    Retrain ML
                  </span>
                  <span className="text-[9px] text-slate-500 dark:text-zinc-400 font-mono">Baseline</span>
                </button>
              </div>

              <button
                onClick={() => onTriggerScenario('reset')}
                disabled={loading}
                className="w-full p-2.5 rounded text-xs font-mono font-semibold border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors flex items-center justify-center space-x-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All Services to Clean Baseline</span>
              </button>
            </div>

            {/* Standard Chaos Scenarios */}
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-zinc-800/80">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 block font-semibold">
                PRECONFIGURED FAULT SCENARIOS
              </span>

              {/* Scenario 1: Benign Flash Crowd */}
              <button
                onClick={() => onTriggerScenario('flash_crowd')}
                disabled={loading}
                className="w-full p-3 rounded text-left border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/60 hover:border-sky-500/50 hover:bg-slate-100 dark:hover:bg-zinc-850 transition-all group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-zinc-100 group-hover:text-sky-500 dark:group-hover:text-sky-400 flex items-center">
                    <Zap className="w-3.5 h-3.5 mr-1.5 text-sky-500 dark:text-sky-400" />
                    1. Benign Flash Crowd Surge
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                    ~25 req/s
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-zinc-400 mt-1">
                  Surges RPS with low load ratio (L̃ &le; 0.08). Verifies SentinelOps suppresses alert storms while Isolation Forest triggers false alarms.
                </p>
              </button>

              {/* Scenario 2: Progressive Memory Leak */}
              <button
                onClick={() => onTriggerScenario('memory_leak')}
                disabled={loading}
                className="w-full p-3 rounded text-left border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/60 hover:border-amber-500/50 hover:bg-slate-100 dark:hover:bg-zinc-850 transition-all group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-zinc-100 group-hover:text-amber-500 dark:group-hover:text-amber-400 flex items-center">
                    <HardDrive className="w-3.5 h-3.5 mr-1.5 text-amber-500 dark:text-amber-400" />
                    2. Progressive Memory Leak
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    order_service
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-zinc-400 mt-1">
                  Injects creeping memory drift. Triggers 1st-order regression slope &beta; &gt; 0.35 and starts proactive TTB countdown ~29.5s early.
                </p>
              </button>

              {/* Scenario 3: Gateway Timeout */}
              <button
                onClick={() => onTriggerScenario('gateway_timeout')}
                disabled={loading}
                className="w-full p-3 rounded text-left border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/60 hover:border-rose-500/50 hover:bg-slate-100 dark:hover:bg-zinc-850 transition-all group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-zinc-100 group-hover:text-rose-500 dark:group-hover:text-rose-400 flex items-center">
                    <Clock className="w-3.5 h-3.5 mr-1.5 text-rose-500 dark:text-rose-400" />
                    3. Gateway Timeout / Contention
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                    payment_service
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-zinc-400 mt-1">
                  Spikes downstream latency to 2.5s while throughput stalls (L̃ &gt;&gt; 0.08). Tests bivariate ratio root-cause localization.
                </p>
              </button>

              {/* Scenario 4: Cascade Failure */}
              <button
                onClick={() => onTriggerScenario('cascade_failure')}
                disabled={loading}
                className="w-full p-3 rounded text-left border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/60 hover:border-rose-500/50 hover:bg-slate-100 dark:hover:bg-zinc-850 transition-all group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-zinc-100 group-hover:text-rose-500 dark:group-hover:text-rose-400 flex items-center">
                    <Layers className="w-3.5 h-3.5 mr-1.5 text-rose-500 dark:text-rose-400" />
                    4. Systemic Cascade Failure
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                    All Services
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-zinc-400 mt-1">
                  Correlated failure across cluster testing detection latency and alert storm containment.
                </p>
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-slate-200 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-zinc-400">
            <span>Press ESC or click outside to dismiss</span>
            <button
              onClick={onClose}
              className="px-3 py-1 rounded bg-slate-200 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 hover:bg-slate-300 dark:hover:bg-zinc-700 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
