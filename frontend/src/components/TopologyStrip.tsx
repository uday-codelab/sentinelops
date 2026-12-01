import React from 'react';
import { Globe, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ServiceMetrics, ServiceName } from '../types/sentinel';

interface TopologyStripProps {
  services: Record<string, ServiceMetrics>;
  selectedService: ServiceName;
  onSelectService: (service: ServiceName) => void;
  isTrafficActive: boolean;
}

const NODES: Array<{ key: ServiceName; label: string; port: number }> = [
  { key: 'user_service', label: 'user_service', port: 8001 },
  { key: 'order_service', label: 'order_service', port: 8002 },
  { key: 'payment_service', label: 'payment_service', port: 8003 },
];

export const TopologyStrip: React.FC<TopologyStripProps> = ({
  services,
  selectedService,
  onSelectService,
  isTrafficActive,
}) => {
  // Compute gateway RPS across services
  const totalRps = Object.values(services).reduce((acc, s) => acc + (s?.rps || 0), 0);
  const avgRps = totalRps > 0 ? totalRps / Math.max(1, Object.keys(services).length) : 0;
  const isHighTraffic = avgRps >= 5.0;

  return (
    <div className="sre-panel rounded-md p-3 select-none">
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-800 dark:border-zinc-800/80 border-slate-200">
        <div className="flex items-center space-x-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
            SERVICE MESH TOPOLOGY &amp; FLOW GRAPH
          </span>
          <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-mono">
            &bull; CLICK TO FOCUS TELEMETRY CHARTS
          </span>
        </div>

        <div className="flex items-center space-x-3 text-[10px] font-mono text-slate-600 dark:text-zinc-400">
          <span className="flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5" /> Normal
          </span>
          <span className="flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5" /> Precursor
          </span>
          <span className="flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-1.5" /> SLA Breach
          </span>
        </div>
      </div>

      {/* Horizontal Interactive Topology Flow */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto py-1">
        {/* Ingress Gateway Node with ample min-width to avoid truncation */}
        <div className="flex-shrink-0 min-w-[165px] flex items-center p-2 rounded border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/60">
          <div className="p-1.5 rounded bg-slate-200 dark:bg-zinc-800 text-sky-600 dark:text-sky-400 mr-2 flex-shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div className="font-mono overflow-hidden">
            <div className="text-[11px] font-bold text-slate-900 dark:text-zinc-100 whitespace-nowrap">
              Ingress Gateway
            </div>
            <div className="text-[10px] text-slate-500 dark:text-zinc-500 flex items-center whitespace-nowrap">
              <span className={`w-1.5 h-1.5 rounded-full mr-1 ${isTrafficActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400 dark:bg-zinc-600'}`} />
              {isTrafficActive ? (isHighTraffic ? 'Traffic Surge' : 'Active Traffic') : 'Idle Baseline'}
            </div>
          </div>
        </div>

        {/* Animated Connector to User Svc */}
        <div className="flex-1 flex items-center justify-center min-w-[20px]">
          <svg className="w-full h-4 overflow-visible" preserveAspectRatio="none">
            <line 
              x1="0" y1="8" x2="100%" y2="8" 
              stroke={isTrafficActive ? '#0284c7' : '#94a3b8'} 
              strokeWidth="1.5" 
              strokeDasharray="4 4" 
              className={isTrafficActive ? 'animate-flow' : ''} 
            />
          </svg>
        </div>

        {/* 3 Service Nodes */}
        {NODES.map((node, idx) => {
          const s = services[node.key] || {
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

          const isSelected = selectedService === node.key;
          const isPrecursor = s.precursor_alert;
          const isBreach = s.severity === 'CRITICAL' || s.static_alert;
          const isSuppressed = s.is_burst_suppressed;

          return (
            <React.Fragment key={node.key}>
              <div
                onClick={() => onSelectService(node.key)}
                className={`flex-1 min-w-[215px] p-2 sm:p-2.5 rounded border transition-all cursor-pointer relative ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/10 ring-1 ring-sky-500/40 shadow-sm'
                    : isPrecursor
                    ? 'border-amber-400 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-500/10 hover:border-amber-500'
                    : isBreach
                    ? 'border-rose-400 dark:border-rose-500/50 bg-rose-50 dark:bg-rose-500/10 hover:border-rose-500'
                    : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-slate-300 dark:hover:border-zinc-700'
                }`}
              >
                {/* Active Focus Pill Indicator */}
                {isSelected && (
                  <span className="absolute -top-1.5 right-2 px-1 rounded bg-sky-600 dark:bg-sky-500 text-white dark:text-zinc-950 font-mono text-[8px] font-bold uppercase tracking-wider shadow-sm">
                    ACTIVE FOCUS
                  </span>
                )}

                {/* Node Top Row: Name on Left, Status Badge on Right with clear spacing */}
                <div className="flex items-center justify-between gap-2 font-mono mb-1.5">
                  <div className="flex items-center space-x-1.5 min-w-0 flex-shrink-0">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      isBreach ? 'bg-rose-500' : isPrecursor ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                    }`} />
                    <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 whitespace-nowrap">
                      {node.label}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-zinc-500 flex-shrink-0">
                      :{node.port}
                    </span>
                  </div>

                  {/* Right-aligned Status Badge without overlap */}
                  <div className="flex-shrink-0 ml-auto">
                    {isPrecursor ? (
                      <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 flex items-center bg-amber-100 dark:bg-amber-500/20 px-1 py-0.2 rounded border border-amber-300 dark:border-amber-500/30">
                        <ShieldAlert className="w-2.5 h-2.5 mr-0.5" /> PRECURSOR
                      </span>
                    ) : isSuppressed ? (
                      <span className="text-[9px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center bg-emerald-100 dark:bg-emerald-500/20 px-1 py-0.2 rounded border border-emerald-300 dark:border-emerald-500/30">
                        <ShieldCheck className="w-2.5 h-2.5 mr-0.5" /> SUPPRESSED
                      </span>
                    ) : (
                      <span className="text-[9px] font-medium text-slate-600 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-800/80 px-1 py-0.2 rounded border border-slate-200 dark:border-zinc-700">
                        HEALTHY
                      </span>
                    )}
                  </div>
                </div>

                {/* Micro Metrics Row */}
                <div className="grid grid-cols-4 gap-1 text-[10px] font-mono tabular-nums pt-1 border-t border-slate-200 dark:border-zinc-800/60">
                  <div>
                    <span className="text-[9px] text-slate-500 dark:text-zinc-500 block">CPU</span>
                    <span className={Number(s?.cpu ?? 25) >= 85 ? 'text-rose-600 dark:text-rose-400 font-bold' : Number(s?.cpu ?? 25) >= 70 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-800 dark:text-zinc-200'}>
                      {Number(s?.cpu ?? 25).toFixed(0)}%
                    </span>
                  </div>

                  <div>
                    <span className="text-[9px] text-slate-500 dark:text-zinc-500 block">MEM</span>
                    <span className={Number(s?.memory ?? 45) >= 85 ? 'text-rose-600 dark:text-rose-400 font-bold' : Number(s?.memory ?? 45) >= 70 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-800 dark:text-zinc-200'}>
                      {Number(s?.memory ?? 45).toFixed(0)}%
                    </span>
                  </div>

                  <div>
                    <span className="text-[9px] text-slate-500 dark:text-zinc-500 block">LAT</span>
                    <span className="text-slate-800 dark:text-zinc-200">
                      {Number(s?.latency_ms ?? 50).toFixed(0)}ms
                    </span>
                  </div>

                  <div>
                    <span className="text-[9px] text-slate-500 dark:text-zinc-500 block">L̃</span>
                    <span className={Number(s?.load_ratio ?? 0.025) <= 0.08 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-amber-600 dark:text-amber-400 font-bold'}>
                      {Number(s?.load_ratio ?? 0.025).toFixed(3)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Flow connector between services */}
              {idx < NODES.length - 1 && (
                <div className="flex-1 flex items-center justify-center min-w-[16px]">
                  <svg className="w-full h-4 overflow-visible" preserveAspectRatio="none">
                    <line 
                      x1="0" y1="8" x2="100%" y2="8" 
                      stroke={isTrafficActive ? '#0284c7' : '#94a3b8'} 
                      strokeWidth="1.5" 
                      strokeDasharray="4 4" 
                      className={isTrafficActive ? 'animate-flow' : ''} 
                    />
                  </svg>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
