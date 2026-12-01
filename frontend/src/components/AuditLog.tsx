import React, { useState } from 'react';
import { 
  ChevronDown, 
  ChevronRight, 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  AlertOctagon 
} from 'lucide-react';
import { AnomalyEvent } from '../types/sentinel';

interface AuditLogProps {
  events: AnomalyEvent[];
  isFullPage?: boolean;
}

const parseDetails = (raw: any): Record<string, any> => {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      try {
        return JSON.parse(raw.replace(/'/g, '"').replace(/True/g, 'true').replace(/False/g, 'false').replace(/None/g, 'null'));
      } catch {
        return {};
      }
    }
  }
  return {};
};

export const AuditLog: React.FC<AuditLogProps> = ({ events, isFullPage = false }) => {
  const [filter, setFilter] = useState<'all' | 'precursor' | 'suppressed' | 'breach'>('all');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const safeEvents = Array.isArray(events) ? events : [];

  const filteredEvents = safeEvents.filter((ev) => {
    if (!ev) return false;
    const details = parseDetails(ev.details);
    const isSuppressed = details.burst_suppressed || details.is_burst_suppressed;
    const isPrecursor = details.precursor_flag || ev.model_name === 'sentinel_precursor';
    const isBreach = ev.severity === 'CRITICAL' || details.static_alert;

    if (filter === 'precursor') return isPrecursor;
    if (filter === 'suppressed') return isSuppressed;
    if (filter === 'breach') return isBreach;
    return true;
  });

  const toggleExpand = (id: number) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="sre-panel rounded-md overflow-hidden">
      {/* Header with Filter Tabs */}
      <div className="px-3.5 py-2 border-b border-slate-200 dark:border-zinc-800/80 bg-slate-100 dark:bg-zinc-900/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
            INCIDENT &amp; SUPPRESSION AUDIT STREAM
          </span>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
            ({filteredEvents.length} INCIDENTS LOGGED)
          </span>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center space-x-1 font-mono text-[10px]">
          <button
            onClick={() => setFilter('all')}
            className={`px-2 py-0.5 rounded transition-colors ${
              filter === 'all' 
                ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 font-bold shadow-xs' 
                : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('precursor')}
            className={`px-2 py-0.5 rounded transition-colors ${
              filter === 'precursor' 
                ? 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800 font-semibold' 
                : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            Precursors
          </button>
          <button
            onClick={() => setFilter('suppressed')}
            className={`px-2 py-0.5 rounded transition-colors ${
              filter === 'suppressed' 
                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800 font-semibold' 
                : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            Suppressed
          </button>
          <button
            onClick={() => setFilter('breach')}
            className={`px-2 py-0.5 rounded transition-colors ${
              filter === 'breach' 
                ? 'bg-rose-100 text-rose-900 border border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800 font-semibold' 
                : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            Breaches
          </button>
        </div>
      </div>

      {/* Stream Table */}
      <div className={`overflow-x-auto ${isFullPage ? 'max-h-[calc(100vh-220px)]' : 'max-h-52'} overflow-y-auto`}>
        {filteredEvents.length === 0 ? (
          <div className="py-12 text-center text-slate-500 dark:text-zinc-400 text-xs font-mono">
            NO INCIDENT EVENTS MATCHING ACTIVE FILTER. TRIGGER CHAOS IN THE LAB TO STREAM DETECTIONS.
          </div>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-zinc-800 text-[9px] uppercase font-mono tracking-wider text-slate-700 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-950/60 sticky top-0 z-10 backdrop-blur-sm">
                <th className="py-1.5 px-3 w-6"></th>
                <th className="py-1.5 px-2 font-medium w-24">Time</th>
                <th className="py-1.5 px-3 font-medium w-28">Service</th>
                <th className="py-1.5 px-3 font-medium w-36">Attribution</th>
                <th className="py-1.5 px-3 font-medium w-36">Classification</th>
                <th className="py-1.5 px-2 font-medium text-right w-16">Score</th>
                <th className="py-1.5 px-3 font-medium text-slate-600 dark:text-zinc-400">Telemetry Snapshot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-zinc-800/60 font-mono text-[11px]">
              {filteredEvents.map((ev) => {
                if (!ev) return null;
                const details = parseDetails(ev.details);
                const isExpanded = expandedId === ev.id;
                const timeStr = ev.time ? new Date(ev.time).toLocaleTimeString() : '';
                const isPrecursor = details.precursor_flag || ev.model_name === 'sentinel_precursor';
                const isSuppressed = details.burst_suppressed || details.is_burst_suppressed;

                return (
                  <React.Fragment key={ev.id}>
                    <tr 
                      onClick={() => toggleExpand(ev.id)}
                      className="hover:bg-zinc-800/40 dark:hover:bg-zinc-800/40 hover:bg-slate-100/80 transition-colors cursor-pointer select-none"
                    >
                      <td className="py-1.5 px-3 text-zinc-500">
                        {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      </td>
                      <td className="py-1.5 px-2 text-zinc-400 tabular-nums">
                        {timeStr}
                      </td>
                      <td className="py-1.5 px-3 font-medium text-zinc-200 dark:text-zinc-200 text-slate-800">
                        {ev.service_name}
                      </td>
                      <td className="py-1.5 px-3 text-zinc-400">
                        {ev.model_name}
                      </td>
                      <td className="py-1.5 px-3">
                        {ev.model_name === 'sentinel_autoheal' || details.remediation ? (
                          <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400 font-bold text-[10px] bg-emerald-500/15 px-1.5 py-0.5 rounded border border-emerald-500/30">
                            <ShieldCheck className="w-3 h-3 mr-1 text-emerald-500" /> AUTO-HEALED
                          </span>
                        ) : isPrecursor ? (
                          <span className="inline-flex items-center text-amber-500 dark:text-amber-400 font-semibold text-[10px]">
                            <ShieldAlert className="w-3 h-3 mr-1" /> PRECURSOR_ALERT
                          </span>
                        ) : isSuppressed ? (
                          <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400 font-semibold text-[10px]">
                            <ShieldCheck className="w-3 h-3 mr-1" /> BURST_SUPPRESSED
                          </span>
                        ) : ev.severity === 'CRITICAL' ? (
                          <span className="inline-flex items-center text-rose-500 dark:text-rose-400 font-semibold text-[10px]">
                            <AlertOctagon className="w-3 h-3 mr-1" /> CRITICAL_BREACH
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-slate-500 dark:text-zinc-400 text-[10px]">
                            <AlertTriangle className="w-3 h-3 mr-1 text-slate-400 dark:text-zinc-500" /> WARNING
                          </span>
                        )}
                      </td>
                      <td className="py-1.5 px-2 text-right tabular-nums text-zinc-300 dark:text-zinc-300 text-slate-700">
                        {Number(ev.anomaly_score ?? 0).toFixed(2)}
                      </td>
                      <td className="py-1.5 px-3 text-[10px] text-slate-500 dark:text-zinc-500 tabular-nums truncate max-w-xs">
                        CPU:{Number(details.cpu_percent ?? 0).toFixed(0)}% &bull; MEM:{Number(details.memory_percent ?? 0).toFixed(0)}% &bull; LAT:{Number((details.latency_seconds ?? 0) * 1000).toFixed(0)}ms &bull; L̃:{Number(details.load_ratio ?? 0).toFixed(3)}
                      </td>
                    </tr>

                    {/* Expandable Root-Cause Inspection Drawer */}
                    {isExpanded && (
                      <tr className="bg-slate-50 dark:bg-zinc-950/80 border-b border-slate-200 dark:border-zinc-800">
                        <td colSpan={7} className="p-3 pl-8">
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-[11px] font-mono">
                            <div className="space-y-0.5 text-slate-600 dark:text-zinc-400">
                              <span className="text-[9px] uppercase font-bold text-slate-500 dark:text-zinc-500 block">TELEMETRY</span>
                              <div>CPU: <strong className="text-slate-900 dark:text-zinc-200">{Number(details.cpu_percent ?? 0).toFixed(1)}%</strong></div>
                              <div>MEM: <strong className="text-slate-900 dark:text-zinc-200">{Number(details.memory_percent ?? 0).toFixed(1)}%</strong></div>
                              <div>RPS: <strong className="text-slate-900 dark:text-zinc-200">{Number(details.requests_total ?? 0).toFixed(1)}</strong></div>
                              <div>LAT: <strong className="text-slate-900 dark:text-zinc-200">{Number((details.latency_seconds ?? 0) * 1000).toFixed(0)}ms</strong></div>
                            </div>

                            <div className="space-y-0.5 text-slate-600 dark:text-zinc-400">
                              <span className="text-[9px] uppercase font-bold text-slate-500 dark:text-zinc-500 block">SENTINEL MATH</span>
                              <div>Ratio L̃: <strong className="text-amber-600 dark:text-amber-300">{Number(details.load_ratio ?? 0).toFixed(4)}</strong></div>
                              <div>Slope β: <strong className="text-amber-600 dark:text-amber-300">{details.trend_slope ? `+${Number(details.trend_slope).toFixed(3)}` : '0.00'}</strong></div>
                              <div>TTB: <strong className="text-amber-600 dark:text-amber-300">{details.ttb_seconds ? `${Number(details.ttb_seconds).toFixed(1)}s` : 'N/A'}</strong></div>
                            </div>

                            <div className="space-y-0.5 text-slate-600 dark:text-zinc-400">
                              <span className="text-[9px] uppercase font-bold text-slate-500 dark:text-zinc-500 block">DETECTOR STATES</span>
                              <div>Static Rule: <strong className={details.static_alert ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400 dark:text-zinc-500'}>{details.static_alert ? 'ALERT' : 'OK'}</strong></div>
                              <div>IsoForest: <strong className={details.iso_forest_alert ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-zinc-500'}>{details.iso_forest_alert ? 'ALERT' : 'OK'}</strong></div>
                              <div>Iso Raw: <strong className="text-slate-800 dark:text-zinc-300">{details.raw_score !== undefined ? Number(details.raw_score).toFixed(4) : 'N/A'}</strong></div>
                            </div>

                            <div className="p-2.5 rounded bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-[10px] text-slate-700 dark:text-zinc-300 font-sans shadow-xs">
                              <span className="font-mono text-slate-500 dark:text-zinc-400 uppercase font-bold text-[9px] block mb-0.5">
                                ROOT-CAUSE MITIGATION
                              </span>
                              {ev.model_name === 'sentinel_autoheal' || details.remediation ? (
                                `Closed-loop autonomous remediation executed. Target microservice recycled ~${details.ttb_saved_seconds || 45}s before catastrophic SLA breach.`
                              ) : isPrecursor ? (
                                `Memory creep detected prior to catastrophic breach. Recommended action: pod recycling / memory optimization before TTB runs out.`
                              ) : isSuppressed ? (
                                `Legitimate burst traffic decoupled from system failure. False positive safely suppressed by bivariate ratio.`
                              ) : (
                                `SLA violation or gateway contention recorded.`
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
