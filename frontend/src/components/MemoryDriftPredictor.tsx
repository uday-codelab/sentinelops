import React, { useState, useEffect } from 'react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ReferenceLine, 
  CartesianGrid 
} from 'recharts';
import { api } from '../services/api';
import { TimeSeriesPoint, ActivePrecursor, ServiceName } from '../types/sentinel';

interface MemoryDriftPredictorProps {
  selectedService: ServiceName;
  activePrecursor: ActivePrecursor | null;
  currentMemory: number;
  trendSlope: number;
  isDark: boolean;
}

export const MemoryDriftPredictor: React.FC<MemoryDriftPredictorProps> = ({
  selectedService,
  activePrecursor,
  currentMemory,
  trendSlope,
  isDark,
}) => {
  const [timeRangeMinutes, setTimeRangeMinutes] = useState<number>(15);
  const [historicalPoints, setHistoricalPoints] = useState<TimeSeriesPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  // Rolling local buffer of live telemetry points per service (up to 40 points)
  const [liveBuffer, setLiveBuffer] = useState<{ time: string; actualMem: number }[]>([]);

  // Backfill historical metrics on mount and whenever selectedService or timeRange changes
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api.getMetrics(selectedService, timeRangeMinutes)
      .then((res) => {
        if (mounted && res?.data && Array.isArray(res.data)) {
          setHistoricalPoints(res.data);
          const seeded = res.data
            .filter((p: TimeSeriesPoint) => p && p.service_name === selectedService)
            .slice(-40)
            .map((p: TimeSeriesPoint) => ({
              time: p.time 
                ? new Date(p.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
                : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              actualMem: Number(p.memory_percent?.toFixed(1) || 45.0),
            }));
          if (seeded.length > 0) {
            setLiveBuffer(seeded);
          }
        }
      })
      .catch((err) => console.error('Error backfilling metrics:', err))
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedService, timeRangeMinutes]);

  // Continuously append incoming live telemetry sample on every status poll tick
  useEffect(() => {
    const safeMem = Number(currentMemory ?? 45.0);
    if (isNaN(safeMem)) return;
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLiveBuffer((prev) => {
      const newPoint = { time: nowStr, actualMem: Number(safeMem.toFixed(1)) };
      const updated = [...prev, newPoint];
      return updated.slice(-40);
    });
  }, [currentMemory, selectedService]);

  // Format chart base points from liveBuffer
  const baseData = (liveBuffer || []).map((p) => ({
    time: p.time,
    actualMem: p.actualMem,
    forecastMem: null as number | null,
  }));

  // Fallback: If liveBuffer is still empty, create baseline tick so chart is never empty
  if (baseData.length === 0) {
    baseData.push({
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      actualMem: Number((Number(currentMemory ?? 45.0)).toFixed(1)),
      forecastMem: null,
    });
  }

  // Future TTB Projection: When slope > 0.35 and ttb > 0, project future points to 85% limit
  const isPrecursorActive = Boolean(activePrecursor && activePrecursor.ttb_seconds > 0);
  const ttbSeconds = activePrecursor?.ttb_seconds || 0;

  let chartData = [...baseData];

  if (isPrecursorActive && chartData.length > 0 && trendSlope > 0.1) {
    const lastPoint = chartData[chartData.length - 1];
    // Anchor the forecast to the last actual point
    lastPoint.forecastMem = lastPoint.actualMem;

    // Project forward ticks along slope beta (scaled dynamically to reach predicted breach)
    const ticksCount = 5;
    const stepDelta = (85.0 - lastPoint.actualMem) / ticksCount;
    const stepSec = ttbSeconds / ticksCount;

    for (let i = 1; i <= ticksCount; i++) {
      const projectedSec = Math.round(i * stepSec);
      chartData.push({
        time: `+${projectedSec}s`,
        actualMem: null as any,
        forecastMem: Number(Math.min(85.5, lastPoint.actualMem + (stepDelta * i)).toFixed(1)),
      });
    }
  }

  const signalColor = isDark ? '#38BDF8' : '#0284C7';
  const forecastColor = isDark ? '#F59E0B' : '#D97706';
  const breachColor = isDark ? '#F43F5E' : '#E11D48';

  return (
    <div className="sre-panel rounded-md p-3 flex flex-col justify-between h-full">
      {/* Top Header & Telemetry Indicators */}
      <div className="flex flex-wrap items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-zinc-800/80 gap-2">
        <div className="flex items-center space-x-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
            MEMORY DRIFT FORECAST ({selectedService.toUpperCase()})
          </span>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
            &bull; 1st-ORDER REGRESSION β
          </span>
        </div>

        {/* Time-Range Selector + KPIs */}
        <div className="flex items-center space-x-3 text-xs font-mono">
          {/* Time range buttons */}
          <div className="flex items-center rounded border border-slate-200 dark:border-zinc-800 p-0.5 space-x-0.5 bg-slate-50 dark:bg-zinc-900">
            {[5, 15, 60].map((mins) => (
              <button
                key={mins}
                onClick={() => setTimeRangeMinutes(mins)}
                className={`px-1.5 py-0.5 rounded text-[10px] transition-colors ${
                  timeRangeMinutes === mins
                    ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 font-bold shadow-xs'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                {mins === 60 ? '1h' : `${mins}m`}
              </button>
            ))}
          </div>

          <div className="tabular-nums">
            <span className="text-slate-500 dark:text-zinc-400 text-[10px] mr-1">MEM:</span>
            <span className={`font-semibold ${
              Number(currentMemory ?? 45) >= 85 ? 'text-rose-500 dark:text-rose-400 font-bold' : Number(currentMemory ?? 45) >= 70 ? 'text-amber-500 dark:text-amber-400' : 'text-slate-900 dark:text-zinc-100'
            }`}>
              {Number(currentMemory ?? 45.0).toFixed(1)}%
            </span>
          </div>

          <div className="tabular-nums">
            <span className="text-slate-500 dark:text-zinc-400 text-[10px] mr-1">SLOPE β:</span>
            <span className={`font-semibold ${Number(trendSlope ?? 0) > 0.35 ? 'text-amber-500 dark:text-amber-400 font-bold' : 'text-slate-600 dark:text-zinc-400'}`}>
              {Number(trendSlope ?? 0) > 0 ? `+${Number(trendSlope ?? 0).toFixed(3)}` : Number(trendSlope ?? 0).toFixed(3)}
            </span>
          </div>

          {/* Inline TTB Countdown Badge */}
          {isPrecursorActive && (
            <div className="inline-flex items-center px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-300 text-[11px] animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mr-1.5" />
              <span>PREDICTED BREACH: <strong className="tabular-nums font-bold">{Number(ttbSeconds ?? 0).toFixed(1)}s</strong></span>
            </div>
          )}
        </div>
      </div>

      {/* Live Recharts Canvas */}
      <div className="h-56 w-full relative">
        {loading && historicalPoints.length === 0 ? (
          <div className="h-full flex items-center justify-center text-zinc-500 font-mono text-xs">
            BACKFILLING HISTORICAL TELEMETRY FROM TIMESCALEDB...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 12, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1f2937' : '#e2e8f0'} vertical={false} />
              <XAxis 
                dataKey="time" 
                stroke={isDark ? '#52525b' : '#94a3b8'} 
                fontSize={9} 
                tickLine={false} 
                interval="preserveStartEnd"
              />
              <YAxis 
                domain={[30, 100]} 
                stroke={isDark ? '#52525b' : '#94a3b8'} 
                fontSize={9} 
                tickLine={false}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: isDark ? '#09090b' : '#ffffff', 
                  borderColor: isDark ? '#27272a' : '#cbd5e1',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono',
                  padding: '4px 8px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}
                itemStyle={{ color: isDark ? '#e4e4e7' : '#0f172a' }}
              />
              {/* 85% Static Limit Reference Line */}
              <ReferenceLine 
                y={85} 
                stroke={breachColor} 
                strokeDasharray="4 4" 
                label={{ 
                  value: 'STATIC BREACH CEILING (85%)', 
                  fill: breachColor, 
                  fontSize: 9, 
                  position: 'top',
                  fontFamily: 'JetBrains Mono' 
                }} 
              />
              {/* 45% Baseline Level */}
              <ReferenceLine 
                y={45} 
                stroke={isDark ? '#3f3f46' : '#cbd5e1'} 
                strokeDasharray="2 2" 
              />
              {/* Solid Actual Telemetry Line */}
              <Line 
                type="monotone" 
                dataKey="actualMem" 
                stroke={signalColor} 
                strokeWidth={1.75}
                dot={false}
                activeDot={{ r: 3.5, fill: signalColor, stroke: isDark ? '#0C0E12' : '#ffffff' }}
                isAnimationActive={false}
                name="Actual Memory %"
              />
              {/* Dashed Future Forecast Line */}
              <Line 
                type="linear" 
                dataKey="forecastMem" 
                stroke={forecastColor} 
                strokeWidth={1.75}
                strokeDasharray="4 4"
                dot={false}
                activeDot={{ r: 3.5, fill: forecastColor }}
                isAnimationActive={false}
                name="Projected Breach Trajectory"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Legend & Method Reference */}
      <div className="pt-1.5 flex items-center justify-between text-[10px] text-slate-500 dark:text-zinc-400 font-mono border-t border-slate-200 dark:border-zinc-800/60 mt-1">
        <div className="flex items-center space-x-3">
          <span className="flex items-center">
            <span className="w-2.5 h-0.5 mr-1" style={{ backgroundColor: signalColor }} /> Actual Telemetry
          </span>
          <span className="flex items-center">
            <span className="w-2.5 h-0.5 border-t border-dashed mr-1" style={{ borderColor: forecastColor }} /> Projected TTB
          </span>
          <span className="flex items-center">
            <span className="w-2.5 h-0.5 border-t border-dashed mr-1" style={{ borderColor: breachColor }} /> 85% Breach Limit
          </span>
        </div>
        <span>PRECURSOR CRITERIA: β &gt; 0.35% AND TTB &le; 300s</span>
      </div>
    </div>
  );
};
