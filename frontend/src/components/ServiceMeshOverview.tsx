import React from 'react';
import { ServiceMetrics, FaultMode, ServiceName } from '../types/sentinel';

interface ServiceMeshOverviewProps {
  services: Record<string, ServiceMetrics>;
  onInjectFault: (service: ServiceName, mode: FaultMode) => void;
  selectedService: ServiceName;
  onSelectService: (service: ServiceName) => void;
  loading: boolean;
}

const SERVICE_ROWS: Array<{ key: ServiceName; name: string; port: number }> = [
  { key: 'user_service', name: 'user_service', port: 8001 },
  { key: 'order_service', name: 'order_service', port: 8002 },
  { key: 'payment_service', name: 'payment_service', port: 8003 },
];

export const ServiceMeshOverview: React.FC<ServiceMeshOverviewProps> = ({
  services,
  onInjectFault,
  selectedService,
  onSelectService,
  loading,
}) => {
  return (
    <div className="sre-panel rounded-md overflow-hidden">
      {/* Header Bar */}
      <div className="px-3 py-1.5 border-b border-slate-200 dark:border-zinc-800/80 bg-slate-100 dark:bg-zinc-900/60 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
            SERVICE TELEMETRY MATRIX
          </span>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
            &bull; SELECT ROW TO FOCUS CHARTS
          </span>
        </div>
        <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
          THRESHOLD LIMITS: CPU &ge; 85% &bull; MEM &ge; 85% &bull; LAT &ge; 500ms
        </span>
      </div>

      {/* Dense Matrix Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-zinc-800 text-[10px] uppercase font-mono tracking-wider text-slate-700 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-950/40">
              <th className="py-1.5 px-3 font-medium">Service</th>
              <th className="py-1.5 px-3 font-medium w-36">CPU Load</th>
              <th className="py-1.5 px-3 font-medium w-40">Memory (Limit 85%)</th>
              <th className="py-1.5 px-3 font-medium text-right w-24">Throughput</th>
              <th className="py-1.5 px-3 font-medium text-right w-20">Latency</th>
              <th className="py-1.5 px-3 font-medium text-right w-28">Ratio L̃</th>
              <th className="py-1.5 px-3 font-medium text-center w-24">State</th>
              <th className="py-1.5 px-3 font-medium text-right">Surgical Fault</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-zinc-800/70 font-mono text-xs">
            {SERVICE_ROWS.map(({ key, name, port }) => {
              const s = services[key] || {
                status: 'offline',
                fault_mode: 'normal',
                cpu: 25.0,
                memory: 45.0,
                latency_ms: 50.0,
                error_rate: 0.0,
                rps: 2.0,
                trend_slope: 0.0,
                load_ratio: 0.025,
                ttb_seconds: 0.0,
                precursor_alert: false,
                is_burst_suppressed: false,
                static_alert: false,
                iso_forest_alert: false,
                sentinel_alert: false,
                severity: 'NORMAL',
              };

              const isSelected = selectedService === key;
              const isPrecursor = s.precursor_alert;
              const isBreach = s.severity === 'CRITICAL' || s.static_alert;
              const isBenignSuppressed = s.is_burst_suppressed;

              return (
                <tr 
                  key={key} 
                  onClick={() => onSelectService(key)}
                  className={`transition-colors cursor-pointer select-none ${
                    isSelected
                      ? 'bg-sky-500/10 dark:bg-sky-500/10'
                      : isPrecursor
                      ? 'bg-amber-950/20'
                      : isBreach
                      ? 'bg-rose-950/20'
                      : 'hover:bg-zinc-800/30 dark:hover:bg-zinc-800/30 hover:bg-slate-50'
                  }`}
                >
                  {/* Service Name & Port */}
                  <td className="py-2 px-3">
                    <div className="flex items-center space-x-2 font-sans">
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        s.status === 'offline' 
                          ? 'bg-zinc-600' 
                          : isBreach 
                          ? 'bg-rose-500' 
                          : isPrecursor 
                          ? 'bg-amber-400 animate-pulse' 
                          : 'bg-emerald-500'
                      }`} />
                      <span className={`font-medium ${isSelected ? 'text-sky-600 dark:text-sky-400 font-semibold' : 'text-slate-900 dark:text-zinc-100'}`}>
                        {name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400">:{port}</span>
                      {s.fault_mode !== 'normal' && (
                        <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-amber-100 dark:bg-zinc-800 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-zinc-700 uppercase">
                          {s.fault_mode.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* CPU Load */}
                  <td className="py-2 px-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] tabular-nums">
                        <span className={Number(s?.cpu ?? 25) >= 85 ? 'text-rose-600 dark:text-rose-400 font-bold' : Number(s?.cpu ?? 25) >= 70 ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-slate-900 dark:text-zinc-100'}>
                          {Number(s?.cpu ?? 25).toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1 w-full bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            Number(s?.cpu ?? 25) >= 85 ? 'bg-rose-500' : Number(s?.cpu ?? 25) >= 70 ? 'bg-amber-500' : 'bg-slate-400 dark:bg-zinc-400'
                          }`}
                          style={{ width: `${Math.min(100, Number(s?.cpu ?? 25))}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  {/* Memory Load */}
                  <td className="py-2 px-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] tabular-nums">
                        <span className={Number(s?.memory ?? 45) >= 85 ? 'text-rose-600 dark:text-rose-400 font-bold' : Number(s?.memory ?? 45) >= 70 ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-slate-900 dark:text-zinc-100'}>
                          {Number(s?.memory ?? 45).toFixed(1)}%
                        </span>
                        {Number(s?.trend_slope ?? 0) > 0.35 && (
                          <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono">
                            β=+{Number(s?.trend_slope ?? 0).toFixed(2)}
                          </span>
                        )}
                      </div>
                      <div className="h-1 w-full bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden relative">
                        <div className="absolute top-0 bottom-0 left-[85%] w-px bg-rose-500 z-10" />
                        <div
                          className={`h-full transition-all duration-300 ${
                            Number(s?.memory ?? 45) >= 85 ? 'bg-rose-500' : Number(s?.memory ?? 45) >= 70 ? 'bg-amber-500' : 'bg-slate-400 dark:bg-zinc-400'
                          }`}
                          style={{ width: `${Math.min(100, Number(s?.memory ?? 45))}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  {/* Throughput RPS */}
                  <td className="py-2 px-3 text-right tabular-nums text-slate-900 dark:text-zinc-100">
                    {Number(s?.rps ?? 2.0).toFixed(1)} <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-normal">rps</span>
                  </td>

                  {/* Latency ms */}
                  <td className="py-2 px-3 text-right tabular-nums text-slate-900 dark:text-zinc-100">
                    {Number(s?.latency_ms ?? 50.0).toFixed(0)} <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-normal">ms</span>
                  </td>

                  {/* Bivariate Ratio L_tilde */}
                  <td className="py-2 px-3 text-right tabular-nums">
                    <span className={`font-semibold ${
                      Number(s?.load_ratio ?? 0.025) <= 0.08 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                    }`}>
                      {Number(s?.load_ratio ?? 0.025).toFixed(4)}
                    </span>
                  </td>

                  {/* State Badge */}
                  <td className="py-2 px-3 text-center">
                    {isPrecursor ? (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 animate-pulse">
                        PRECURSOR
                      </span>
                    ) : isBenignSuppressed ? (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        SUPPRESSED
                      </span>
                    ) : isBreach ? (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-500/40">
                        BREACH
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-700 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700">
                        HEALTHY
                      </span>
                    )}
                  </td>

                  {/* Surgical Fault Triggers */}
                  <td className="py-2 px-3 text-right font-sans" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center space-x-1">
                      <button
                        onClick={() => onInjectFault(key, 'normal')}
                        disabled={loading}
                        className={`h-5 px-1.5 rounded text-[10px] font-mono transition-colors ${
                          s.fault_mode === 'normal'
                            ? 'bg-slate-100 text-slate-700 border border-slate-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 font-medium'
                            : 'bg-white dark:bg-zinc-850 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-800 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800'
                        }`}
                      >
                        Normal
                      </button>

                      {key === 'order_service' && (
                        <button
                          onClick={() => onInjectFault('order_service', 'memory_leak')}
                          disabled={loading}
                          className={`h-5 px-1.5 rounded text-[10px] font-mono transition-colors ${
                            s.fault_mode === 'memory_leak'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700 font-semibold'
                              : 'bg-slate-100 dark:bg-zinc-800/80 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-transparent hover:text-amber-600 dark:hover:text-amber-300 hover:bg-slate-200 dark:hover:bg-zinc-700'
                          }`}
                        >
                          Mem Leak
                        </button>
                      )}

                      {key === 'payment_service' && (
                        <button
                          onClick={() => onInjectFault('payment_service', 'gateway_timeout')}
                          disabled={loading}
                          className={`h-5 px-1.5 rounded text-[10px] font-mono transition-colors ${
                            s.fault_mode === 'gateway_timeout'
                              ? 'bg-rose-100 text-rose-900 border border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-700 font-semibold'
                              : 'bg-slate-100 dark:bg-zinc-800/80 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-transparent hover:text-rose-600 dark:hover:text-rose-300 hover:bg-slate-200 dark:hover:bg-zinc-700'
                          }`}
                        >
                          Timeout
                        </button>
                      )}

                      <button
                        onClick={() => onInjectFault(key, 'cpu_spike')}
                        disabled={loading}
                        className={`h-5 px-1.5 rounded text-[10px] font-mono transition-colors ${
                          s.fault_mode === 'cpu_spike'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700 font-semibold'
                            : 'bg-slate-100 dark:bg-zinc-800/80 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-transparent hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-200 dark:hover:bg-zinc-700'
                        }`}
                      >
                        CPU
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
