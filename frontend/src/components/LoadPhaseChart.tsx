import React from 'react';
import { 
  ResponsiveContainer, 
  ComposedChart, 
  Scatter, 
  Line, 
  ReferenceArea,
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid
} from 'recharts';
import { TimeSeriesPoint, ServiceMetrics, ServiceName } from '../types/sentinel';

interface LoadPhaseChartProps {
  selectedService: ServiceName;
  metrics: TimeSeriesPoint[];
  currentStatus?: ServiceMetrics;
  isDark: boolean;
}

export const LoadPhaseChart: React.FC<LoadPhaseChartProps> = ({
  selectedService,
  metrics,
  currentStatus,
  isDark,
}) => {
  // Extract historical points for selected service (last 15 points)
  const historyData = (metrics || [])
    .filter((m) => m && m.service_name === selectedService)
    .slice(-15)
    .map((m, index, arr) => {
      const isLatest = index === arr.length - 1;
      return {
        rps: Number(m.requests_total?.toFixed(1) ?? 2.0),
        latencyMs: Number(((m.latency_seconds ?? 0.05) * 1000).toFixed(0)),
        opacity: (index + 1) / (arr.length || 1),
        isLatest,
      };
    });

  // Current live point with defensive null-guards
  const currentRps = Number(currentStatus?.rps?.toFixed(1) ?? 2.0);
  const currentLat = Number(currentStatus?.latency_ms?.toFixed(0) ?? 50);
  const currentRatio = Number(currentStatus?.load_ratio ?? 0.025);
  const isSuppressed = currentStatus?.is_burst_suppressed || (currentRatio <= 0.08 && currentRps > 10);

  const livePoint = [{
    rps: currentRps,
    latencyMs: currentLat,
    currentRatio,
  }];

  // Construct clean diagonal boundary line: Latency (ms) = 80 * RPS (L_tilde = 0.08 s/req)
  const boundaryLine = [
    { rps: 0, boundary: 0 },
    { rps: 10, boundary: 800 },
    { rps: 18.75, boundary: 1500 },
  ];

  return (
    <div className="sre-panel rounded-md p-3 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-zinc-800/80 gap-2">
        <div className="flex items-center space-x-2 whitespace-nowrap min-w-0">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100 whitespace-nowrap truncate">
            BIVARIATE PHASE-SPACE (L̃ = LATENCY / RPS)
          </span>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono whitespace-nowrap shrink-0">
            &bull; STAGE 1 DECOUPLING
          </span>
        </div>

        {/* Live Ratio Pill */}
        <div className="flex items-center space-x-2 text-[10px] font-mono whitespace-nowrap shrink-0">
          <span className="text-slate-500 dark:text-zinc-400">RATIO:</span>
          <span className={`font-bold tabular-nums ${
            currentRatio <= 0.08 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'
          }`}>
            {(Number(currentRatio ?? 0.025)).toFixed(4)}
          </span>
          <span className={`px-1.5 py-0.2 rounded font-semibold ${
            isSuppressed 
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' 
              : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-transparent'
          }`}>
            {isSuppressed ? 'ELASTIC BURST' : 'NORMAL / DEGRADATION'}
          </span>
        </div>
      </div>

      {/* 2D Phase Canvas */}
      <div className="h-56 w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart margin={{ top: 10, right: 15, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1f2937' : '#e2e8f0'} />
            <XAxis 
              type="number" 
              dataKey="rps" 
              name="Throughput" 
              unit=" rps" 
              domain={[0, 35]} 
              stroke={isDark ? '#52525b' : '#94a3b8'} 
              fontSize={9} 
              tickLine={false}
            />
            <YAxis 
              type="number" 
              dataKey="latencyMs" 
              name="Latency" 
              unit=" ms" 
              domain={[0, 1500]} 
              stroke={isDark ? '#52525b' : '#94a3b8'} 
              fontSize={9} 
              tickLine={false}
            />
            <Tooltip 
              cursor={{ strokeDasharray: '3 3' }} 
              contentStyle={{ 
                backgroundColor: isDark ? '#09090b' : '#ffffff', 
                borderColor: isDark ? '#27272a' : '#cbd5e1',
                borderRadius: '4px',
                fontSize: '11px',
                fontFamily: 'JetBrains Mono',
                padding: '4px 8px'
              }}
            />

            {/* Elastic Surge Region ReferenceArea */}
            <ReferenceArea 
              x1={10} x2={35} y1={0} y2={400} 
              fill="#10b981" 
              fillOpacity={isDark ? 0.06 : 0.09} 
            />
            {/* Degradation Contention Region ReferenceArea */}
            <ReferenceArea 
              x1={0} x2={10} y1={500} y2={1500} 
              fill="#f43f5e" 
              fillOpacity={isDark ? 0.06 : 0.09} 
            />

            {/* Diagonal Boundary Line: Latency = 80 * RPS (L_tilde = 0.08) */}
            <Line 
              data={boundaryLine} 
              type="linear" 
              dataKey="boundary" 
              stroke={isDark ? '#64748b' : '#94a3b8'} 
              strokeWidth={1.5} 
              strokeDasharray="4 4" 
              dot={false}
              isAnimationActive={false}
              name="L̃ Boundary (0.08 s/req)"
            />

            {/* Fading Trajectory Dots */}
            <Scatter 
              data={historyData} 
              fill={isDark ? '#38bdf8' : '#0284c7'} 
              fillOpacity={0.4}
              isAnimationActive={false}
              name="Historical Telemetry Trail"
            />

            {/* Bright Current Live Telemetry Point */}
            <Scatter 
              data={livePoint} 
              fill={currentRatio <= 0.08 ? '#10b981' : '#f43f5e'} 
              shape="circle"
              name="Live Current State"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Decision Boundary Explanation */}
      <div className="pt-1.5 flex items-center justify-between text-[10px] font-mono border-t border-slate-200 dark:border-zinc-800/60 mt-1">
        <span className="text-emerald-600 dark:text-emerald-400">
          &bull; Elastic Surge Zone: High RPS &amp; Latency &le; 80ms &rarr; Suppressed
        </span>
        <span className="text-rose-600 dark:text-rose-400">
          &bull; Contention Zone: Low RPS &amp; Latency &gt; 500ms &rarr; Root-Cause Alert
        </span>
      </div>
    </div>
  );
};
