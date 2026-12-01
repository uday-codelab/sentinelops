import React from 'react';
import { SentinelMatrix } from '../types/sentinel';

interface ChaosControlPanelProps {
  matrix: SentinelMatrix;
  onTriggerScenario: (scenario: 'flash_crowd' | 'memory_leak' | 'gateway_timeout' | 'cascade_failure' | 'reset') => void;
  loading: boolean;
}

const SERVICES = ['user_service', 'order_service', 'payment_service'];
const SERVICE_ABBR: Record<string, string> = {
  user_service: 'user',
  order_service: 'order',
  payment_service: 'payment',
};

export const ChaosControlPanel: React.FC<ChaosControlPanelProps> = ({
  matrix,
  onTriggerScenario,
  loading,
}) => {
  return (
    <div className="bg-[#111113] border border-zinc-800 rounded-md p-3 flex flex-col justify-between h-full space-y-2.5">
      {/* 1. Compact Scenario Launcher Bar */}
      <div>
        <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-zinc-800/80">
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-zinc-300">
            CHAOS BENCHMARK INJECTOR
          </span>
          <button
            onClick={() => onTriggerScenario('reset')}
            disabled={loading}
            className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-emerald-400 hover:bg-zinc-700 transition-colors border border-zinc-700/80"
          >
            Reset All
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => onTriggerScenario('flash_crowd')}
            disabled={loading}
            className="p-1.5 text-left rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850 transition-colors group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-medium text-zinc-200 group-hover:text-white">
                1. Flash Crowd
              </span>
              <span className="text-[9px] font-mono text-zinc-500">25 rps</span>
            </div>
            <p className="text-[9px] text-zinc-500 truncate mt-0.5">
              Tests surge suppression
            </p>
          </button>

          <button
            onClick={() => onTriggerScenario('memory_leak')}
            disabled={loading}
            className="p-1.5 text-left rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850 transition-colors group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-medium text-zinc-200 group-hover:text-white">
                2. Mem Leak
              </span>
              <span className="text-[9px] font-mono text-amber-500">order</span>
            </div>
            <p className="text-[9px] text-zinc-500 truncate mt-0.5">
              Tests drift β & TTB
            </p>
          </button>

          <button
            onClick={() => onTriggerScenario('gateway_timeout')}
            disabled={loading}
            className="p-1.5 text-left rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850 transition-colors group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-medium text-zinc-200 group-hover:text-white">
                3. Gateway
              </span>
              <span className="text-[9px] font-mono text-rose-500">payment</span>
            </div>
            <p className="text-[9px] text-zinc-500 truncate mt-0.5">
              Tests load decoupling
            </p>
          </button>

          <button
            onClick={() => onTriggerScenario('cascade_failure')}
            disabled={loading}
            className="p-1.5 text-left rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850 transition-colors group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-medium text-zinc-200 group-hover:text-white">
                4. Cascade
              </span>
              <span className="text-[9px] font-mono text-rose-400">cluster</span>
            </div>
            <p className="text-[9px] text-zinc-500 truncate mt-0.5">
              Correlated failure
            </p>
          </button>
        </div>
      </div>

      {/* 2. Compact 3-Way Strategy Comparison Matrix */}
      <div>
        <div className="flex items-center justify-between pb-1 mb-1.5 border-b border-zinc-800/80">
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-zinc-300">
            3-WAY DETECTION MATRIX
          </span>
          <span className="text-[9px] text-zinc-500 font-mono">LIVE EVALUATION</span>
        </div>

        <div className="border border-zinc-800 rounded overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 text-[9px] uppercase font-mono tracking-wider text-zinc-500 bg-zinc-950/60">
                <th className="py-1 px-2 font-medium">Svc</th>
                <th className="py-1 px-1.5 font-medium text-center">Static</th>
                <th className="py-1 px-1.5 font-medium text-center">IsoForest</th>
                <th className="py-1 px-2 font-medium text-right text-zinc-300">SentinelOps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70 font-mono text-[10px]">
              {SERVICES.map((svcKey) => {
                const staticVal = matrix?.static_rule?.[svcKey] || 'OK';
                const isoVal = matrix?.isolation_forest?.[svcKey] || 'OK';
                const sentinelVal = matrix?.sentinel_precursor?.[svcKey] || 'OK';

                return (
                  <tr key={svcKey} className="hover:bg-zinc-850/40">
                    <td className="py-1 px-2 text-zinc-400">
                      {SERVICE_ABBR[svcKey]}
                    </td>

                    {/* Static Rule */}
                    <td className="py-1 px-1.5 text-center">
                      {staticVal === 'CRITICAL' ? (
                        <span className="px-1 py-0.2 rounded bg-rose-500/20 text-rose-400 font-bold text-[9px]">
                          ALERT
                        </span>
                      ) : (
                        <span className="text-zinc-600 text-[9px]">OK</span>
                      )}
                    </td>

                    {/* Isolation Forest */}
                    <td className="py-1 px-1.5 text-center">
                      {isoVal === 'ANOMALY' ? (
                        <span className="px-1 py-0.2 rounded bg-amber-500/20 text-amber-400 font-bold text-[9px]">
                          ANOMALY
                        </span>
                      ) : (
                        <span className="text-zinc-600 text-[9px]">OK</span>
                      )}
                    </td>

                    {/* SentinelOps */}
                    <td className="py-1 px-2 text-right">
                      {sentinelVal === 'PRECURSOR_ALERT' ? (
                        <span className="px-1 py-0.2 rounded bg-amber-500/25 text-amber-300 border border-amber-500/40 font-bold text-[9px] animate-pulse">
                          PRECURSOR
                        </span>
                      ) : sentinelVal === 'BURST_SUPPRESSED' ? (
                        <span className="px-1 py-0.2 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold text-[9px]">
                          SUPPRESSED
                        </span>
                      ) : sentinelVal === 'CRITICAL' ? (
                        <span className="px-1 py-0.2 rounded bg-rose-500/25 text-rose-300 font-bold text-[9px]">
                          CRITICAL
                        </span>
                      ) : (
                        <span className="text-emerald-500 font-medium text-[9px]">OK</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
